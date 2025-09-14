# Large CSV File Processor

A Node.js application for efficiently generating and processing large CSV files containing sales data. This project demonstrates how to handle large datasets (1+ million records) using streaming techniques to avoid memory issues.

## Features

- **Efficient CSV Generation**: Generates 1 million sales records using streaming to prevent memory overflow
- **Streaming CSV Processing**: Processes large CSV files using Node.js streams and csv-parser
- **Aggregated Reporting**: Generates monthly sales reports with statistics (count, min, max, average, standard deviation)
- **Comprehensive Testing**: Full test suite with unit and integration tests
- **Memory Efficient**: Uses streaming approach to handle large files without loading everything into memory

## Project Structure

```
├── src/
│   ├── generateSales.js    # CSV generator for sales data
│   └── generateReport.js   # CSV processor and report generator
├── tests/
│   ├── generateSales.test.js
│   └── generateReport.test.js
├── package.json
├── jest.config.js
└── README.md
```

## Installation

1. Clone or download the project
2. Install dependencies:

```bash
npm install
```

## Usage

### 1. Generate Sales Data

Generate a CSV file with 1 million sales records:

```bash
npm run generate
```

This will create a `sales.csv` file with the following columns:
- `id`: Unique record identifier
- `order_id`: Order ID (1-2,000,000)
- `customer_id`: Customer ID (1-50,000)
- `total`: Order total (10.00 - 10,010.00)
- `date`: Order date (2020-2024)

### 2. Generate Sales Report

Process the sales data and generate an aggregated report:

```bash
npm run report
```

This will create a `report.csv` file with monthly aggregated data:
- `year`: Year
- `month`: Month (1-12)
- `number_of_sales`: Total number of sales
- `maximum`: Maximum order value
- `minimum`: Minimum order value
- `average`: Average order value
- `standard_deviation`: Standard deviation of order values

### 3. Run Tests

Execute the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## Technical Details

### Memory Efficiency

Both scripts use streaming techniques to handle large files efficiently:

- **CSV Generation**: Uses `fs.createWriteStream()` with batched writes to prevent memory buildup
- **CSV Processing**: Uses `csv-parser` with Node.js streams to process records one at a time
- **Progress Tracking**: Shows progress for long-running operations

### Data Generation

The sales data generator creates realistic data:
- **Date Range**: 2020-2024 (5 years of data)
- **Customer Base**: 50,000 unique customers
- **Order Range**: 1-2 million orders
- **Price Range**: $10.00 - $10,010.00 with realistic distribution

### Performance

Typical performance on modern hardware:
- **CSV Generation**: ~30-60 seconds for 1M records
- **Report Generation**: ~10-20 seconds for 1M records
- **Memory Usage**: <100MB regardless of file size

## API Reference

### SalesDataGenerator

```javascript
const SalesDataGenerator = require('./src/generateSales');

const generator = new SalesDataGenerator();
await generator.generateCSV();
```

**Methods:**
- `generateCSV()`: Generates the sales CSV file
- `generateRecord(id)`: Generates a single sales record
- `getRandomDate()`: Generates a random date within the range
- `getRandomTotal()`: Generates a random order total

### SalesReportGenerator

```javascript
const SalesReportGenerator = require('./src/generateReport');

const reportGenerator = new SalesReportGenerator('sales.csv', 'report.csv');
await reportGenerator.run();
```

**Methods:**
- `run()`: Complete process from CSV to report
- `processCSV()`: Processes the input CSV file
- `generateReport()`: Generates the aggregated report
- `calculateStandardDeviation(values)`: Calculates standard deviation

## Testing

The test suite includes:

- **Unit Tests**: Test individual methods and functions
- **Integration Tests**: Test complete workflows
- **Performance Tests**: Verify efficiency with large datasets
- **Edge Cases**: Handle various data scenarios

Run specific test files:

```bash
# Test only the generator
npm test -- tests/generateSales.test.js

# Test only the report generator
npm test -- tests/generateReport.test.js
```

## Error Handling

The application includes comprehensive error handling:

- File existence validation
- CSV format validation
- Memory overflow prevention
- Graceful error messages
- Process exit codes

## Dependencies

- **csv-parser**: Efficient CSV parsing with streaming
- **csv-writer**: CSV file generation
- **jest**: Testing framework

## Performance Tips

1. **Use SSD storage** for better I/O performance
2. **Close other applications** during large file processing
3. **Monitor system resources** during execution
4. **Use the streaming approach** for files larger than available RAM

## Troubleshooting

### Common Issues

1. **"Input file not found"**: Run the generator first to create sales.csv
2. **Memory errors**: Ensure you have at least 2GB free RAM
3. **Slow performance**: Check disk space and close other applications

### File Sizes

Expected file sizes:
- `sales.csv`: ~80-100MB (1M records)
- `report.csv`: ~5-10KB (monthly aggregates)

## License

MIT License - feel free to use and modify as needed.

