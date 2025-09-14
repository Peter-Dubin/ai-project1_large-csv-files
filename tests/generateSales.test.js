const fs = require('fs');
const path = require('path');
const SalesDataGenerator = require('../src/generateSales');

describe('SalesDataGenerator', () => {
    let generator;
    const testOutputFile = 'test-sales.csv';

    beforeEach(() => {
        generator = new SalesDataGenerator();
        generator.outputFile = testOutputFile;
        generator.totalRecords = 100; // Use smaller number for testing
    });

    afterEach(() => {
        // Clean up test files
        if (fs.existsSync(testOutputFile)) {
            fs.unlinkSync(testOutputFile);
        }
    });

    describe('getRandomDate', () => {
        test('should return a date within the specified range', () => {
            const date = generator.getRandomDate();
            expect(date).toBeInstanceOf(Date);
            expect(date.getTime()).toBeGreaterThanOrEqual(generator.startDate.getTime());
            expect(date.getTime()).toBeLessThanOrEqual(generator.endDate.getTime());
        });
    });

    describe('getRandomTotal', () => {
        test('should return a valid float with 2 decimal places', () => {
            const total = generator.getRandomTotal();
            expect(typeof total).toBe('number');
            expect(total).toBeGreaterThanOrEqual(10);
            expect(total).toBeLessThanOrEqual(10010);
            
            // Check if it has at most 2 decimal places
            const decimalPlaces = (total.toString().split('.')[1] || '').length;
            expect(decimalPlaces).toBeLessThanOrEqual(2);
        });
    });

    describe('generateRecord', () => {
        test('should generate a valid record with all required fields', () => {
            const record = generator.generateRecord(1);
            
            expect(record).toHaveProperty('id', 1);
            expect(record).toHaveProperty('order_id');
            expect(record).toHaveProperty('customer_id');
            expect(record).toHaveProperty('total');
            expect(record).toHaveProperty('date');
            
            expect(typeof record.order_id).toBe('number');
            expect(typeof record.customer_id).toBe('number');
            expect(typeof record.total).toBe('number');
            expect(typeof record.date).toBe('string');
            
            // Check date format (YYYY-MM-DD)
            expect(record.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        });

        test('should generate unique IDs for different records', () => {
            const record1 = generator.generateRecord(1);
            const record2 = generator.generateRecord(2);
            
            expect(record1.id).toBe(1);
            expect(record2.id).toBe(2);
        });
    });

    describe('recordToCSVLine', () => {
        test('should convert record to proper CSV format', () => {
            const record = {
                id: 1,
                order_id: 12345,
                customer_id: 67890,
                total: 99.99,
                date: '2023-01-15'
            };
            
            const csvLine = generator.recordToCSVLine(record);
            expect(csvLine).toBe('1,12345,67890,99.99,2023-01-15\n');
        });
    });

    describe('generateCSV', () => {
        test('should create a CSV file with correct number of records', async () => {
            await generator.generateCSV();
            
            expect(fs.existsSync(testOutputFile)).toBe(true);
            
            const content = fs.readFileSync(testOutputFile, 'utf8');
            const lines = content.trim().split('\n');
            
            // Should have header + 100 records
            expect(lines).toHaveLength(101);
            expect(lines[0]).toBe('id,order_id,customer_id,total,date');
        });

        test('should create valid CSV format', async () => {
            await generator.generateCSV();
            
            const content = fs.readFileSync(testOutputFile, 'utf8');
            const lines = content.trim().split('\n');
            
            // Check header
            expect(lines[0]).toBe('id,order_id,customer_id,total,date');
            
            // Check a few data lines
            for (let i = 1; i < Math.min(6, lines.length); i++) {
                const fields = lines[i].split(',');
                expect(fields).toHaveLength(5);
                
                // Check that first field is the ID
                expect(parseInt(fields[0])).toBe(i);
                
                // Check that total is a valid number
                expect(parseFloat(fields[3])).not.toBeNaN();
                
                // Check date format
                expect(fields[4]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
            }
        });

        test('should handle large number of records efficiently', async () => {
            generator.totalRecords = 10000;
            const startTime = Date.now();
            
            await generator.generateCSV();
            
            const endTime = Date.now();
            const duration = endTime - startTime;
            
            // Should complete within reasonable time (adjust threshold as needed)
            expect(duration).toBeLessThan(5000); // 5 seconds
            
            const content = fs.readFileSync(testOutputFile, 'utf8');
            const lines = content.trim().split('\n');
            expect(lines).toHaveLength(10001); // header + 10000 records
        });
    });
});

