const fs = require('fs');
const path = require('path');

/**
 * Generates a CSV file with 1 million sales records
 * Uses streaming approach to avoid memory issues
 */
class SalesDataGenerator {
    constructor() {
        this.totalRecords = 1000000;
        this.outputFile = 'sales.csv';
        this.startDate = new Date('2020-01-01');
        this.endDate = new Date('2024-12-31');
    }

    /**
     * Generates a random date between start and end dates
     */
    getRandomDate() {
        const timeDiff = this.endDate.getTime() - this.startDate.getTime();
        const randomTime = Math.random() * timeDiff;
        return new Date(this.startDate.getTime() + randomTime);
    }

    /**
     * Generates a random float with 2 decimal places
     */
    getRandomTotal() {
        return parseFloat((Math.random() * 10000 + 10).toFixed(2));
    }

    /**
     * Generates a single sales record
     */
    generateRecord(id) {
        const orderId = Math.floor(Math.random() * 2000000) + 1;
        const customerId = Math.floor(Math.random() * 50000) + 1;
        const total = this.getRandomTotal();
        const date = this.getRandomDate();
        
        return {
            id,
            order_id: orderId,
            customer_id: customerId,
            total,
            date: date.toISOString().split('T')[0] // YYYY-MM-DD format
        };
    }

    /**
     * Converts record object to CSV line
     */
    recordToCSVLine(record) {
        return `${record.id},${record.order_id},${record.customer_id},${record.total},${record.date}\n`;
    }

    /**
     * Generates the CSV file using streaming
     */
    async generateCSV() {
        console.log(`Starting generation of ${this.totalRecords} sales records...`);
        const startTime = Date.now();

        return new Promise((resolve, reject) => {
            const writeStream = fs.createWriteStream(this.outputFile);
            
            // Write CSV header
            writeStream.write('id,order_id,customer_id,total,date\n');

            let recordsWritten = 0;
            const batchSize = 10000; // Process in batches to avoid blocking

            const writeBatch = () => {
                let batchData = '';
                
                for (let i = 0; i < batchSize && recordsWritten < this.totalRecords; i++) {
                    const record = this.generateRecord(recordsWritten + 1);
                    batchData += this.recordToCSVLine(record);
                    recordsWritten++;
                }

                if (batchData) {
                    writeStream.write(batchData);
                }

                // Show progress
                if (recordsWritten % 100000 === 0) {
                    const progress = ((recordsWritten / this.totalRecords) * 100).toFixed(1);
                    console.log(`Progress: ${progress}% (${recordsWritten}/${this.totalRecords} records)`);
                }

                if (recordsWritten < this.totalRecords) {
                    // Use setImmediate to prevent blocking the event loop
                    setImmediate(writeBatch);
                } else {
                    writeStream.end();
                }
            };

            writeStream.on('finish', () => {
                const endTime = Date.now();
                const duration = (endTime - startTime) / 1000;
                console.log(`✅ Successfully generated ${this.totalRecords} records in ${duration.toFixed(2)} seconds`);
                console.log(`📁 File saved as: ${this.outputFile}`);
                resolve();
            });

            writeStream.on('error', (error) => {
                console.error('❌ Error writing file:', error);
                reject(error);
            });

            // Start writing batches
            writeBatch();
        });
    }
}

// Main execution
async function main() {
    try {
        const generator = new SalesDataGenerator();
        await generator.generateCSV();
    } catch (error) {
        console.error('❌ Generation failed:', error);
        process.exit(1);
    }
}

// Run if this file is executed directly
if (require.main === module) {
    main();
}

module.exports = SalesDataGenerator;
