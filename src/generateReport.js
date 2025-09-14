const fs = require('fs');
const csv = require('csv-parser');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;

/**
 * Processes large CSV files and generates aggregated reports
 * Uses streaming to handle large files efficiently
 */
class SalesReportGenerator {
    constructor(inputFile = 'sales.csv', outputFile = 'report.csv') {
        this.inputFile = inputFile;
        this.outputFile = outputFile;
        this.aggregatedData = new Map(); // year-month -> { count, sum, min, max, values }
    }

    /**
     * Calculates standard deviation from an array of values
     */
    calculateStandardDeviation(values) {
        if (values.length <= 1) return 0;
        
        const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
        const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
        const avgSquaredDiff = squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
        
        return Math.sqrt(avgSquaredDiff);
    }

    /**
     * Processes a single record and updates aggregated data
     */
    processRecord(record) {
        const date = new Date(record.date);
        const year = date.getFullYear();
        const month = date.getMonth() + 1; // getMonth() returns 0-11
        const key = `${year}-${month.toString().padStart(2, '0')}`;
        const total = parseFloat(record.total);

        if (!this.aggregatedData.has(key)) {
            this.aggregatedData.set(key, {
                year,
                month,
                count: 0,
                sum: 0,
                min: total,
                max: total,
                values: []
            });
        }

        const data = this.aggregatedData.get(key);
        data.count++;
        data.sum += total;
        data.min = Math.min(data.min, total);
        data.max = Math.max(data.max, total);
        data.values.push(total);
    }

    /**
     * Processes the CSV file using streaming
     */
    async processCSV() {
        console.log(`📊 Processing ${this.inputFile}...`);
        const startTime = Date.now();
        let recordCount = 0;

        return new Promise((resolve, reject) => {
            const stream = fs.createReadStream(this.inputFile)
                .pipe(csv())
                .on('data', (record) => {
                    this.processRecord(record);
                    recordCount++;
                    
                    // Show progress every 100k records
                    if (recordCount % 100000 === 0) {
                        console.log(`Processed ${recordCount} records...`);
                    }
                })
                .on('end', () => {
                    const endTime = Date.now();
                    const duration = (endTime - startTime) / 1000;
                    console.log(`✅ Processed ${recordCount} records in ${duration.toFixed(2)} seconds`);
                    resolve();
                })
                .on('error', (error) => {
                    console.error('❌ Error processing CSV:', error);
                    reject(error);
                });
        });
    }

    /**
     * Generates the final report CSV
     */
    async generateReport() {
        console.log('📈 Generating report...');
        const startTime = Date.now();

        // Convert aggregated data to array and sort by year-month
        const reportData = Array.from(this.aggregatedData.values())
            .sort((a, b) => {
                if (a.year !== b.year) return a.year - b.year;
                return a.month - b.month;
            })
            .map(data => {
                const average = data.sum / data.count;
                const standardDeviation = this.calculateStandardDeviation(data.values);
                
                return {
                    year: data.year,
                    month: data.month,
                    number_of_sales: data.count,
                    maximum: data.max,
                    minimum: data.min,
                    average: parseFloat(average.toFixed(2)),
                    standard_deviation: parseFloat(standardDeviation.toFixed(2))
                };
            });

        // Create CSV writer
        const csvWriter = createCsvWriter({
            path: this.outputFile,
            header: [
                { id: 'year', title: 'year' },
                { id: 'month', title: 'month' },
                { id: 'number_of_sales', title: 'number_of_sales' },
                { id: 'maximum', title: 'maximum' },
                { id: 'minimum', title: 'minimum' },
                { id: 'average', title: 'average' },
                { id: 'standard_deviation', title: 'standard_deviation' }
            ]
        });

        try {
            await csvWriter.writeRecords(reportData);
            const endTime = Date.now();
            const duration = (endTime - startTime) / 1000;
            
            console.log(`✅ Report generated successfully in ${duration.toFixed(2)} seconds`);
            console.log(`📁 Report saved as: ${this.outputFile}`);
            console.log(`📊 Generated ${reportData.length} monthly reports`);
            
            // Show summary statistics
            const totalSales = reportData.reduce((sum, row) => sum + row.number_of_sales, 0);
            const totalRevenue = reportData.reduce((sum, row) => sum + (row.average * row.number_of_sales), 0);
            
            console.log('\n📈 Summary:');
            console.log(`   Total sales: ${totalSales.toLocaleString()}`);
            console.log(`   Total revenue: $${totalRevenue.toLocaleString()}`);
            console.log(`   Average order value: $${(totalRevenue / totalSales).toFixed(2)}`);
            
        } catch (error) {
            console.error('❌ Error writing report:', error);
            throw error;
        }
    }

    /**
     * Main method to process CSV and generate report
     */
    async run() {
        try {
            // Check if input file exists
            if (!fs.existsSync(this.inputFile)) {
                throw new Error(`Input file '${this.inputFile}' not found. Please generate it first.`);
            }

            await this.processCSV();
            await this.generateReport();
        } catch (error) {
            console.error('❌ Report generation failed:', error);
            throw error;
        }
    }
}

// Main execution
async function main() {
    try {
        const reportGenerator = new SalesReportGenerator();
        await reportGenerator.run();
    } catch (error) {
        console.error('❌ Process failed:', error);
        process.exit(1);
    }
}

// Run if this file is executed directly
if (require.main === module) {
    main();
}

module.exports = SalesReportGenerator;
