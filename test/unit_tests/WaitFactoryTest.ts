import {WaitFactory} from '../utils/WaitFactory.js';
import {WaitProfile} from '../utils/WaitProfile.js';


console.log('\n--- Testing QUICK wait profile ---');

console.log('Timeout:', WaitFactory.getTimeout(WaitProfile.QUICK));

console.log('Polling interval:', WaitFactory.getPollingInterval(WaitProfile.QUICK));


console.log('\n--- Testing NORMAL wait profile ---');

console.log('Timeout:', WaitFactory.getTimeout(WaitProfile.NORMAL));

console.log('Polling interval:', WaitFactory.getPollingInterval(WaitProfile.NORMAL));


console.log('\n--- Testing ASYNC wait profile ---');

console.log('Timeout:', WaitFactory.getTimeout(WaitProfile.ASYNC));

console.log('Polling interval:', WaitFactory.getPollingInterval(WaitProfile.ASYNC));


console.log('\n--- Testing PAGE_LOAD wait profile ---');

console.log('Timeout:', WaitFactory.getTimeout(WaitProfile.PAGE_LOAD));

console.log('Polling interval:', WaitFactory.getPollingInterval(WaitProfile.PAGE_LOAD));


console.log('\n--- Testing ALERT wait profile ---');

console.log('Timeout:', WaitFactory.getTimeout(WaitProfile.ALERT));

console.log('Polling interval:', WaitFactory.getPollingInterval(WaitProfile.ALERT));


console.log('\n--- Testing BROWSER_STATE wait profile ---');

console.log('Timeout:', WaitFactory.getTimeout(WaitProfile.BROWSER_STATE));

console.log('Polling interval:', WaitFactory.getPollingInterval(WaitProfile.BROWSER_STATE));