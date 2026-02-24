import 'package:flutter/material.dart';
import 'package:koffo/presentation/ui/authentication/login_screen.dart';
import 'package:koffo/presentation/ui/authentication/otp_screen.dart';
import 'package:koffo/presentation/ui/home/home_screen.dart';
import 'package:koffo/presentation/ui/splash/splash_screen.dart';

class Routes {
  static const String splashScreen = '/splashScreen';
  static const String loginScreen = '/loginScreen';
  static const String otpScreen = '/otpScreen';
  static const String homeScreen = '/homeScreen';

  static Route<dynamic> generateRoute(RouteSettings settings) {
    switch (settings.name) {
      case splashScreen:
        return _fadeAnimation(const SplashScreen());
      case loginScreen:
        return _fadeAnimation(const LoginScreen());
      case otpScreen:
        final arg = settings.arguments as OtpScreen;
        return _fadeAnimation(OtpScreen(phoneNumber: arg.phoneNumber));
      case homeScreen:
        return _fadeAnimation(const HomeScreen());
      default:
        return _fadeAnimation(const SplashScreen());
    }
  }

  static PageRouteBuilder _fadeAnimation(Widget child) {
    return PageRouteBuilder(
      pageBuilder: (context, animation, secondaryAnimation) => child,
      transitionDuration: const Duration(milliseconds: 0),
      transitionsBuilder: (context, animation, secondaryAnimation, child) {
        return FadeTransition(
          opacity: Tween<double>(begin: 0.0, end: 1.0).animate(
            CurvedAnimation(parent: animation, curve: Curves.easeInOutBack),
          ),
          child: child,
        );
      },
    );
  }
}
