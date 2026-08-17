import type { TestContext } from './test/utils/TestContext.js';

interface CucumberScenarioWorld {
    gherkinDocument: {
        uri: string;
    };
}

export const config = {

    beforeScenario: function (
        world: CucumberScenarioWorld,
        context: TestContext
    ): void {

        context.featureUri =
            world.gherkinDocument.uri;
    },

    runner: 'local',
    specs: [
        './test/features/**/*.feature'
    ],

    exclude: [],
    maxInstances: 1,
    capabilities: [
        {
            browserName: 'chrome'
        }
    ],

    logLevel: 'info',
    bail: 0,
    baseUrl: 'https://ui.freecrm.com',
    waitforTimeout: 10000,
    connectionRetryTimeout: 120000,
    connectionRetryCount: 3,
    framework: 'cucumber',
    reporters: [
        'spec'
    ],

    cucumberOpts: {

        import: [
            './test/utils/TestContext.ts',
            './test/stepdefinitions/CommonGivenTestSteps.ts',
            './test/stepdefinitions/CommonWhenTestSteps.ts',
            './test/stepdefinitions/CommonThenTestSteps.ts',
            './test/stepdefinitions/CommonHooks.ts'
        ],

        backtrace: false,
        dryRun: false,
        failFast: false,
        snippets: true,
        source: true,
        strict: false,
        tagExpression: '',
        timeout: 60000,
        ignoreUndefinedDefinitions: false
    }
};