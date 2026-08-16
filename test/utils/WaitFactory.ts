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
}