import {LocatorRegistry} from '../utils/LocatorRegistry.js';


console.log('\n--- Testing scanAll() ---');

LocatorRegistry.scanAll();

console.log('Loaded pages:', LocatorRegistry.getPageNames());


console.log('\n--- Testing page metadata ---');

console.log('Login page URL:', LocatorRegistry.getPageUrl('Login'));

console.log('Login page title:', LocatorRegistry.getPageTitle('Login'));

console.log('Login URL regex:', LocatorRegistry.getUrlRegex('Login'));


console.log('\n--- Testing single locator ---');

const usernameCandidates = LocatorRegistry.getCandidates('Login', 'username');

console.log('Username candidates:', usernameCandidates);


console.log('\n--- Testing fallback locators ---');

const loginButtonCandidates = LocatorRegistry.getCandidates('Login', 'login_button');

console.log('Login button candidates:', loginButtonCandidates);


console.log('\n--- Testing CreateNewContact locators ---');

const saveButtonCandidates = LocatorRegistry.getCandidates('CreateNewContact', 'save_button');

console.log('Save button candidates:', saveButtonCandidates);


console.log('\n--- Testing locator names ---');

const createContactLocatorNames = LocatorRegistry.getLocatorNames('CreateNewContact');

console.log('CreateNewContact locator count:', createContactLocatorNames.length);

console.log('CreateNewContact locators:', createContactLocatorNames);


console.log('\n--- Testing interpolation ---');

const interpolated = LocatorRegistry.interpolate("//div[text()='{value}']", {
    value: 'Active'
});

console.log('Interpolated locator:', interpolated);

console.log('\n--- Testing missing page handling ---');

try {
    LocatorRegistry.getPageMeta('NonExistentPage');
} catch (error) {
    console.log('Expected error:', error instanceof Error ? error.message : error);
}


console.log('\n--- Testing missing locator handling ---');

try {
    LocatorRegistry.getCandidates('Login', 'non_existent_locator');
} catch (error) {
    console.log('Expected error:', error instanceof Error ? error.message : error);
}


console.log('\n--- Testing unsupported locator strategy ---');

try {
    LocatorRegistry.parseLocatorLine('magic, //input');
} catch (error) {
    console.log('Expected error:', error instanceof Error ? error.message : error);
}


console.log('\n--- Testing malformed locator ---');

try {
    LocatorRegistry.parseLocatorLine("//input[@name='username']");
} catch (error) {
    console.log('Expected error:', error instanceof Error ? error.message : error);
}


console.log('\n--- Testing unresolved interpolation parameter ---');

try {
    LocatorRegistry.interpolate("//div[text()='{value}']", {});
} catch (error) {
    console.log('Expected error:', error instanceof Error ? error.message : error);
}

console.log('\n--- Testing explicit wait profile ---');

console.log('Login username wait profile:', LocatorRegistry.getWaitProfile('Login', 'username'));


console.log('\n--- Testing default wait profile ---');

console.log('CreateNewContact sidebar wait profile:', LocatorRegistry.getWaitProfile('CreateNewContact', 'sidebar'));


console.log('\n--- Testing page load check true ---');

console.log('CreateNewContact page_heading page load check:', LocatorRegistry.isPageLoadCheckLocator('CreateNewContact', 'page_heading'));


console.log('\n--- Testing page load check default false ---');

console.log('CreateNewContact sidebar page load check:', LocatorRegistry.isPageLoadCheckLocator('CreateNewContact', 'sidebar'));