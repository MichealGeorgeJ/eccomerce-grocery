import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:koffo/presentation/resources/app_assets.dart';
import 'package:koffo/presentation/resources/app_colors.dart';
import 'package:koffo/presentation/resources/app_routes.dart';
import 'package:permission_handler/permission_handler.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  double _opacity = 0.0;

  @override
  void initState() {
    super.initState();
    initSplash();
  }

  Future<void> initSplash() async {
    Future.delayed(const Duration(milliseconds: 500), () {
      if (mounted) {
        setState(() {
          _opacity = 1.0;
        });
      }
    });
    // await Future.delayed(const Duration(seconds: 2));
    // if (Platform.isAndroid) {
    //   await _requestNotificationPermission();
    // }
    await Future.delayed(const Duration(milliseconds: 500));

    if (mounted) {
      navigateToNextScreen();
    }
  }

  Future<void> _requestNotificationPermission() async {
    final status = await Permission.notification.status;

    if (status.isDenied) {
      // Request permission
      final result = await Permission.notification.request();
      print('Notification permission: $result');

      if (result.isPermanentlyDenied) {
        // Show dialog to open settings
        _showPermissionDialog();
      }
    } else if (status.isPermanentlyDenied) {
      _showPermissionDialog();
    }
  }

  void _showPermissionDialog() {
    if (!mounted) return;

    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (BuildContext context) {
        return AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          title: Row(
            children: [
              Icon(
                Icons.notifications_active,
                color: AppColors.headingTextColor,
                size: 28,
              ),
              const SizedBox(width: 12),
              const Text('Enable Notifications'),
            ],
          ),
          content: const Text(
            'Allow AL Connect to send you notifications for important updates, messages, and alerts.',
            style: TextStyle(fontSize: 14),
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(context).pop();
              },
              child: Text('Skip', style: TextStyle(color: Colors.grey[600])),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.of(context).pop();
                openAppSettings();
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.headingTextColor,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
              child: const Text('Open Settings'),
            ),
          ],
        );
      },
    );
  }

  Future<void> navigateToNextScreen() async {
    // final userId = await SecureStorageHelper.getString("userId");

    // if (userId != null && userId.isNotEmpty) {
    //   Navigator.pushNamedAndRemoveUntil(
    //       context, Routes.bottomNavigation, (route) => false);
    // } else {
    Navigator.pushNamedAndRemoveUntil(
      context,
      Routes.loginScreen,
      (route) => false,
    );
    // }
  }

  void _setSystemUIOverlayStyle() {
    SystemChrome.setSystemUIOverlayStyle(
      const SystemUiOverlayStyle(
        statusBarColor: Colors.transparent,
        statusBarIconBrightness: Brightness.dark,
        statusBarBrightness: Brightness.dark,
        systemNavigationBarColor: Colors.white,
        systemNavigationBarIconBrightness: Brightness.dark,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    _setSystemUIOverlayStyle();
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: const SystemUiOverlayStyle(
        statusBarColor: Colors.transparent,
        statusBarIconBrightness: Brightness.dark,
        statusBarBrightness: Brightness.dark,
        systemNavigationBarColor: Colors.white,
        systemNavigationBarIconBrightness: Brightness.dark,
      ),
      child: Scaffold(
        backgroundColor: AppColors.whiteColor,
        body: AnimatedOpacity(
          opacity: _opacity,
          duration: const Duration(seconds: 1),
          child: Center(
            child: Image.asset(AppAssets.appLogo, height: 202, width: 202),
          ),
        ),
      ),
    );
  }
}
