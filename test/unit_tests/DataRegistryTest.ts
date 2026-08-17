import {DataRegistry} from '../utils/DataRegistry.js';
import { UiActions } from '../utils/UiActions.js';

console.log('--- Testing getDataFilePath() ---');

const dataFilePath = DataRegistry.getDataFilePath('test/features/cogmento_login.feature');

console.log('Data file path:', dataFilePath);


console.log('\n--- Testing parseDataFile() ---');

const dataFile = DataRegistry.parseDataFile(dataFilePath);

console.log('Parsed data file:', dataFile);


console.log('\n--- Testing extractDataset() ---');

const dataset = DataRegistry.extractDataset(dataFile, 'HappyPathLogin');

console.log('Extracted dataset:', dataset);


console.log('\n--- Testing splitKey() ---');

const keyParts = DataRegistry.splitKey('login_username_input');

console.log('Parsed key:', keyParts);

console.log('\n--- Testing splitKey() with compound field name ---');

const assertionKeyParts = DataRegistry.splitKey('login_assert_error_message_text');

console.log('Parsed assertion key:', assertionKeyParts);

console.log('\n--- Testing mapDataToFields() ---');

const uiActions = new UiActions();

const mappedDataset = DataRegistry.extractDataset(dataFile, 'HappyPathLogin');

await DataRegistry.mapDataToFields(mappedDataset, 'Login', uiActions);

console.log('\n--- Testing mapDataToFields() with assertion data ---');

const invalidUsernameDataset = DataRegistry.extractDataset(dataFile, 'InvalidUsernameLogin');

await DataRegistry.mapDataToFields(invalidUsernameDataset, 'Login',  uiActions);