package com.zoneminder.zmNinjaNG;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotSame;
import static org.junit.Assert.assertSame;
import static org.junit.Assert.assertTrue;

import javax.net.ssl.HostnameVerifier;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLSocketFactory;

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

    // [A7] A second plugin instance in the same process (the activity was
    // recreated) must restore the defaults from before any instance changed them.
    @Test
    public void a7SecondInstanceRestoresTheProcessDefaults() {
        SSLSocketFactory factory = HttpsURLConnection.getDefaultSSLSocketFactory();
        HostnameVerifier verifier = HttpsURLConnection.getDefaultHostnameVerifier();
        try {
            SSLTrustPlugin first = new SSLTrustPlugin();
            first.load();
            first.installFingerprintTrustManager();
            // The install swallows its errors; without this the test passes when nothing changed.
            assertNotSame(factory, HttpsURLConnection.getDefaultSSLSocketFactory());

            SSLTrustPlugin second = new SSLTrustPlugin();
            second.load();
            second.restoreOriginalCerts();

            assertSame(factory, HttpsURLConnection.getDefaultSSLSocketFactory());
            assertSame(verifier, HttpsURLConnection.getDefaultHostnameVerifier());
        } finally {
            HttpsURLConnection.setDefaultSSLSocketFactory(factory);
            HttpsURLConnection.setDefaultHostnameVerifier(verifier);
        }
    }
}
