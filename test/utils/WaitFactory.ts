import {
    WaitProfile, WaitProfileConfig
} from './WaitProfile.js';

import type {
    WaitSettings
} from './WaitProfile.js';

export class WaitFactory {

    static getWaitSettings(profile: WaitProfile): WaitSettings {

        return WaitProfileConfig[profile];
    }

    static getTimeout(profile: WaitProfile): number {

        return this
            .getWaitSettings(profile).timeout;
    }

    static getPollingInterval(profile: WaitProfile): number {

        return this
            .getWaitSettings(profile).pollingInterval;
    }

    static async waitUntil(condition: () => Promise<boolean>, profile: WaitProfile, timeoutMessage?: string): Promise<void> {

        const settings = this.getWaitSettings(profile);

        const options = {
            timeout: settings.timeout,
            interval: settings.pollingInterval, ...(timeoutMessage !== undefined ? {timeoutMsg: timeoutMessage} : {})
        };

        await browser.waitUntil(condition, options);
    }
}