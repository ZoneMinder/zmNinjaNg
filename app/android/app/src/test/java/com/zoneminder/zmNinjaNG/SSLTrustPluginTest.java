package com.zoneminder.zmNinjaNG;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class SSLTrustPluginTest {

    private static final String PIN = "AB:CD:EF";
    private static final String OTHER = "12:34:56";

    @Test
    public void pinnedHostRejectsCertificateIssuedForAnotherName() {
        assertFalse(SSLTrustPlugin.hostnameAccepted(true, false, PIN, OTHER));
    }

    @Test
    public void pinnedHostAcceptsItsPinnedCertificateWhateverItsName() {
        assertTrue(SSLTrustPlugin.hostnameAccepted(true, false, PIN, PIN));
    }

    @Test
    public void hostWithMatchingNameIsAccepted() {
        assertTrue(SSLTrustPlugin.hostnameAccepted(true, true, PIN, OTHER));
        assertTrue(SSLTrustPlugin.hostnameAccepted(true, true, null, OTHER));
    }

    @Test
    public void hostWithNoPinIsAcceptedForFirstTimeSetup() {
        assertTrue(SSLTrustPlugin.hostnameAccepted(true, false, null, OTHER));
        assertTrue(SSLTrustPlugin.hostnameAccepted(true, false, "", OTHER));
    }

    @Test
    public void pinnedHostWithUnreadableCertificateIsRejected() {
        assertFalse(SSLTrustPlugin.hostnameAccepted(true, false, PIN, null));
    }

    @Test
    public void disabledTrustFallsBackToTheStandardCheck() {
        assertTrue(SSLTrustPlugin.hostnameAccepted(false, true, null, null));
        assertFalse(SSLTrustPlugin.hostnameAccepted(false, false, null, OTHER));
    }
}
