/**
 * Master Test Runner
 * Runs all test suites and generates comprehensive report
 */

const { run } = require('node:test');
const { spec: specReporter } = require('node:test/reporters');
const fs = require('fs');
const path = require('path');

console.log('═══════════════════════════════════════════════════════════════');
console.log('  HJ Chat Desktop - Comprehensive Test Suite');
console.log('═══════════════════════════════════════════════════════════════\n');

const testFiles = [
    './security.test.js',
    './ui-components.test.js',
    './feature-integration.test.js',
    './e2e-scenarios.test.js'
];

const startTime = Date.now();
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const failures = [];

async function runTests() {
    console.log('Starting test execution...\n');

    for (const testFile of testFiles) {
        const testPath = path.join(__dirname, testFile);

        if (!fs.existsSync(testPath)) {
            console.log(`⚠️  Warning: ${testFile} not found, skipping...\n`);
            continue;
        }

        console.log(`\n${'─'.repeat(60)}`);
        console.log(`Running: ${testFile}`);
        console.log('─'.repeat(60));

        try {
            const stream = run({
                files: [testPath],
                concurrency: true,
                timeout: 30000,
            });

            stream.on('test:pass', (test) => {
                passedTests++;
                totalTests++;
            });

            stream.on('test:fail', (test) => {
                failedTests++;
                totalTests++;
                failures.push({
                    suite: testFile,
                    test: test.name,
                    error: test.error?.message || 'Unknown error'
                });
            });

            stream.compose(specReporter);
            stream.pipe(process.stdout);

            await new Promise((resolve, reject) => {
                stream.on('end', resolve);
                stream.on('error', reject);
            });

        } catch (error) {
            console.error(`\n❌ Error running ${testFile}:`, error.message);
            failedTests++;
        }
    }

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    // Generate report
    console.log('\n' + '═'.repeat(60));
    console.log('  TEST EXECUTION SUMMARY');
    console.log('═'.repeat(60));
    console.log(`\nTotal Tests:   ${totalTests}`);
    console.log(`✅ Passed:      ${passedTests} (${totalTests > 0 ? ((passedTests / totalTests) * 100).toFixed(1) : 0}%)`);
    console.log(`❌ Failed:      ${failedTests} (${totalTests > 0 ? ((failedTests / totalTests) * 100).toFixed(1) : 0}%)`);
    console.log(`⏱️  Duration:    ${duration}s`);

    if (failures.length > 0) {
        console.log('\n' + '═'.repeat(60));
        console.log('  FAILED TESTS');
        console.log('═'.repeat(60));
        failures.forEach((failure, index) => {
            console.log(`\n${index + 1}. ${failure.suite}`);
            console.log(`   Test: ${failure.test}`);
            console.log(`   Error: ${failure.error}`);
        });
    }

    console.log('\n' + '═'.repeat(60));

    // Save results to file
    const reportPath = path.join(__dirname, '..', 'TEST-RESULTS.json');
    const report = {
        timestamp: new Date().toISOString(),
        summary: {
            total: totalTests,
            passed: passedTests,
            failed: failedTests,
            duration: duration,
            passRate: totalTests > 0 ? ((passedTests / totalTests) * 100).toFixed(2) : 0
        },
        suites: testFiles.map(file => ({
            name: file,
            status: fs.existsSync(path.join(__dirname, file)) ? 'executed' : 'skipped'
        })),
        failures: failures
    };

    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`\n📊 Detailed results saved to: TEST-RESULTS.json`);

    // Create markdown report
    const markdownReport = generateMarkdownReport(report);
    const mdReportPath = path.join(__dirname, '..', 'TEST-EXECUTION-RESULTS.md');
    fs.writeFileSync(mdReportPath, markdownReport);
    console.log(`📄 Markdown report saved to: TEST-EXECUTION-RESULTS.md`);

    console.log('\n' + '═'.repeat(60));
    console.log('  Test execution complete!');
    console.log('═'.repeat(60) + '\n');

    // Exit with appropriate code
    process.exit(failedTests > 0 ? 1 : 0);
}

function generateMarkdownReport(report) {
    const passRate = report.summary.passRate;
    const status = passRate === '100.00' ? '✅ PASSED' :
                   passRate >= '80.00' ? '⚠️ MOSTLY PASSED' : '❌ FAILED';

    let markdown = `# Test Execution Results
**Generated:** ${new Date(report.timestamp).toLocaleString()}
**Status:** ${status}
**Overall Pass Rate:** ${passRate}%

## Summary

| Metric | Value |
|--------|-------|
| Total Tests | ${report.summary.total} |
| ✅ Passed | ${report.summary.passed} (${passRate}%) |
| ❌ Failed | ${report.summary.failed} (${(100 - parseFloat(passRate)).toFixed(2)}%) |
| ⏱️ Duration | ${report.summary.duration}s |

## Test Suites

`;

    report.suites.forEach(suite => {
        const statusEmoji = suite.status === 'executed' ? '✅' : '⚠️';
        markdown += `- ${statusEmoji} ${suite.name} - ${suite.status}\n`;
    });

    if (report.failures.length > 0) {
        markdown += `\n## Failed Tests (${report.failures.length})\n\n`;
        report.failures.forEach((failure, index) => {
            markdown += `### ${index + 1}. ${failure.suite}\n`;
            markdown += `**Test:** ${failure.test}\n\n`;
            markdown += `**Error:** \`${failure.error}\`\n\n`;
        });
    }

    markdown += `\n## Test Coverage

### ✅ Tested Areas
- UI Components (buttons, toggles, inputs, selects)
- Feature Integration (all modules)
- Security (XSS, CSRF, injection prevention)
- End-to-End Scenarios (complete workflows)
- Module Loading and Registration
- File Structure Integrity
- Code Quality Checks

### 📝 Recommended Manual Testing
- Visual UI inspection
- Theme switching visual verification
- File attachment with various file types
- Voice input recording
- API connection testing with real keys
- MCP server connections
- Performance profiling
- Cross-platform compatibility

## Next Steps

`;

    if (report.summary.failed > 0) {
        markdown += `1. ⚠️ **Fix ${report.summary.failed} failing test(s)**\n`;
        markdown += `2. Re-run tests to verify fixes\n`;
        markdown += `3. Perform manual testing\n`;
    } else {
        markdown += `1. ✅ All automated tests passed!\n`;
        markdown += `2. Proceed with manual testing checklist\n`;
        markdown += `3. Perform user acceptance testing\n`;
    }

    markdown += `\n---
*Generated by HJ Chat Desktop Test Suite*
`;

    return markdown;
}

// Run all tests
runTests().catch(error => {
    console.error('Fatal error running tests:', error);
    process.exit(1);
});
