package com.frigateviewer

import com.facebook.react.PackageList
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.modules.network.OkHttpClientProvider
import com.reactnativenavigation.NavigationApplication
import com.reactnativenavigation.NavigationPackage
import com.reactnativenavigation.react.NavigationReactNativeHost

class MainApplication : NavigationApplication() {
    override val reactNativeHost: ReactNativeHost = object : NavigationReactNativeHost(this) {
        override fun getJSMainModuleName() = "index"

        override fun getUseDeveloperSupport() = BuildConfig.DEBUG

        public override fun getPackages(): List<ReactPackage> =
            PackageList(this).packages.apply {
                add(NavigationPackage())
                add(AppPackage())
            }

        override val isHermesEnabled = BuildConfig.IS_HERMES_ENABLED

        override val isNewArchEnabled = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
    }

    override val reactHost: ReactHost
        get() = getDefaultReactHost(this, reactNativeHost)

    override fun onCreate() {
        OkHttpClientProvider.setOkHttpClientFactory(MtlsOkHttpFactory(this))
        super.onCreate()
    }
}
