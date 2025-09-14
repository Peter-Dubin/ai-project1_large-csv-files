const fs = require('fs');
const path = require('path');
const SalesReportGenerator = require('../src/generateReport');

describe('SalesReportGenerator', () => {
    let reportGenerator;
    const testInputFile = 'test-sales.csv';
    const testOutputFile = 'test-report.csv';

    beforeEach(() => {
        reportGenerator = new SalesReportGenerator(testInputFile, testOutputFile);
    });

    afterEach(() => {
        // Clean up test files
        if (fs.existsSync(testInputFile)) {
            fs.unlinkSync(testInputFile);
        }
        if (fs.existsSync(testOutputFile)) {
            fs.unlinkSync(testOutputFile);
        }
    });

    describe('calculateStandardDeviation', () => {
        test('should calculate correct standard deviation', () => {
            const values = [2, 4, 4, 4, 5, 5, 7, 9];
            const stdDev = reportGenerator.calculateStandardDeviation(values);
            expect(stdDev).toBeCloseTo(2.0, 1);
        });

        test('should return 0 for single value', () => {
            const values = [5];
            const stdDev = reportGenerator.calculateStandardDeviation(values);
            expect(stdDev).toBe(0);
        });

        test('should return 0 for empty array', () => {
            const values = [];
            const stdDev = reportGenerator.calculateStandardDeviation(values);
            expect(stdDev).toBe(0);
        });
    });

    describe('processRecord', () => {
        test('should process a single record correctly', () => {
            const record = {
                id: '1',
                order_id: '12345',
                customer_id: '67890',
                total: '99.99',
                date: '2023-01-15'
            };

            reportGenerator.processRecord(record);

            expect(reportGenerator.aggregatedData.size).toBe(1);
            expect(reportGenerator.aggregatedData.has('2023-01')).toBe(true);

            const data = reportGenerator.aggregatedData.get('2023-01');
            expect(data.year).toBe(2023);
            expect(data.month).toBe(1);
            expect(data.count).toBe(1);
            expect(data.sum).toBe(99.99);
            expect(data.min).toBe(99.99);
            expect(data.max).toBe(99.99);
            expect(data.values).toEqual([99.99]);
        });

        test('should aggregate multiple records for same month', () => {
            const records = [
                { id: '1', order_id: '1', customer_id: '1', total: '50.00', date: '2023-01-15' },
                { id: '2', order_id: '2', customer_id: '2', total: '100.00', date: '2023-01-20' },
                { id: '3', order_id: '3', customer_id: '3', total: '75.00', date: '2023-01-25' }
            ];

            records.forEach(record => reportGenerator.processRecord(record));

            expect(reportGenerator.aggregatedData.size).toBe(1);
            const data = reportGenerator.aggregatedData.get('2023-01');
            
            expect(data.count).toBe(3);
            expect(data.sum).toBe(225.00);
            expect(data.min).toBe(50.00);
            expect(data.max).toBe(100.00);
            expect(data.values).toEqual([50.00, 100.00, 75.00]);
        });

        test('should handle records from different months', () => {
            const records = [
                { id: '1', order_id: '1', customer_id: '1', total: '50.00', date: '2023-01-15' },
                { id: '2', order_id: '2', customer_id: '2', total: '100.00', date: '2023-02-20' },
                { id: '3', order_id: '3', customer_id: '3', total: '75.00', date: '2023-01-25' }
            ];

            records.forEach(record => reportGenerator.processRecord(record));

            expect(reportGenerator.aggregatedData.size).toBe(2);
            expect(reportGenerator.aggregatedData.has('2023-01')).toBe(true);
            expect(reportGenerator.aggregatedData.has('2023-02')).toBe(true);

            const janData = reportGenerator.aggregatedData.get('2023-01');
            const febData = reportGenerator.aggregatedData.get('2023-02');

            expect(janData.count).toBe(2);
            expect(febData.count).toBe(1);
        });
    });

    describe('generateReport', () => {
        beforeEach(() => {
            // Set up test data
            reportGenerator.aggregatedData.set('2023-01', {
                year: 2023,
                month: 1,
                count: 2,
                sum: 150.00,
                min: 50.00,
                max: 100.00,
                values: [50.00, 100.00]
            });
            reportGenerator.aggregatedData.set('2023-02', {
                year: 2023,
                month: 2,
                count: 1,
                sum: 75.00,
                min: 75.00,
                max: 75.00,
                values: [75.00]
            });
        });

        test('should generate report CSV with correct format', async () => {
            await reportGenerator.generateReport();

            expect(fs.existsSync(testOutputFile)).toBe(true);

            const content = fs.readFileSync(testOutputFile, 'utf8');
            const lines = content.trim().split('\n');

            // Should have header + 2 data rows
            expect(lines).toHaveLength(3);
            expect(lines[0]).toBe('year,month,number_of_sales,maximum,minimum,average,standard_deviation');
        });

        test('should calculate correct statistics in report', async () => {
            await reportGenerator.generateReport();

            const content = fs.readFileSync(testOutputFile, 'utf8');
            const lines = content.trim().split('\n');
            const header = lines[0].split(',');
            const janData = lines[1].split(',');
            const febData = lines[2].split(',');

            // Check January data
            expect(parseInt(janData[0])).toBe(2023); // year
            expect(parseInt(janData[1])).toBe(1); // month
            expect(parseInt(janData[2])).toBe(2); // number_of_sales
            expect(parseFloat(janData[3])).toBe(100.00); // maximum
            expect(parseFloat(janData[4])).toBe(50.00); // minimum
            expect(parseFloat(janData[5])).toBe(75.00); // average
            expect(parseFloat(janData[6])).toBeCloseTo(25.00, 1); // standard_deviation

            // Check February data
            expect(parseInt(febData[0])).toBe(2023); // year
            expect(parseInt(febData[1])).toBe(2); // month
            expect(parseInt(febData[2])).toBe(1); // number_of_sales
            expect(parseFloat(febData[3])).toBe(75.00); // maximum
            expect(parseFloat(febData[4])).toBe(75.00); // minimum
            expect(parseFloat(febData[5])).toBe(75.00); // average
            expect(parseFloat(febData[6])).toBe(0.00); // standard_deviation
        });
    });

    describe('processCSV', () => {
        beforeEach(() => {
            // Create a test CSV file
            const testData = `id,order_id,customer_id,total,date
1,12345,67890,99.99,2023-01-15
2,12346,67891,149.50,2023-01-20
3,12347,67892,75.25,2023-02-10
4,12348,67893,200.00,2023-02-15`;

            fs.writeFileSync(testInputFile, testData);
        });

        test('should process CSV file and aggregate data correctly', async () => {
            await reportGenerator.processCSV();

            expect(reportGenerator.aggregatedData.size).toBe(2);
            expect(reportGenerator.aggregatedData.has('2023-01')).toBe(true);
            expect(reportGenerator.aggregatedData.has('2023-02')).toBe(true);

            const janData = reportGenerator.aggregatedData.get('2023-01');
            const febData = reportGenerator.aggregatedData.get('2023-02');

            expect(janData.count).toBe(2);
            expect(janData.sum).toBe(249.49);
            expect(janData.min).toBe(99.99);
            expect(janData.max).toBe(149.50);

            expect(febData.count).toBe(2);
            expect(febData.sum).toBe(275.25);
            expect(febData.min).toBe(75.25);
            expect(febData.max).toBe(200.00);
        });
    });

    describe('run (integration test)', () => {
        beforeEach(() => {
            // Create a test CSV file
            const testData = `id,order_id,customer_id,total,date
1,12345,67890,99.99,2023-01-15
2,12346,67891,149.50,2023-01-20
3,12347,67892,75.25,2023-02-10
4,12348,67893,200.00,2023-02-15
5,12349,67894,125.75,2023-03-05`;

            fs.writeFileSync(testInputFile, testData);
        });

        test('should complete full process from CSV to report', async () => {
            await reportGenerator.run();

            expect(fs.existsSync(testOutputFile)).toBe(true);

            const content = fs.readFileSync(testOutputFile, 'utf8');
            const lines = content.trim().split('\n');

            // Should have header + 3 data rows (Jan, Feb, Mar)
            expect(lines).toHaveLength(4);
            expect(lines[0]).toBe('year,month,number_of_sales,maximum,minimum,average,standard_deviation');

            // Verify all months are present and sorted
            const dataLines = lines.slice(1);
            expect(dataLines[0]).toContain('2023,1,'); // January
            expect(dataLines[1]).toContain('2023,2,'); // February
            expect(dataLines[2]).toContain('2023,3,'); // March
        });

        test('should throw error if input file does not exist', async () => {
            const nonExistentGenerator = new SalesReportGenerator('non-existent.csv', testOutputFile);
            
            await expect(nonExistentGenerator.run()).rejects.toThrow();
        });
    });
});

