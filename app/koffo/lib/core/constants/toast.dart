import 'package:flutter/widgets.dart';
import 'package:toastification/toastification.dart';

class AppToast {
  static void success(String message) {
    toastification.show(
      title: const Text('Success'),
      description: Text(message),
      type: ToastificationType.success,
      autoCloseDuration: const Duration(seconds: 2),
    );
  }

  static void error(String message) {
    toastification.show(
      title: const Text('Error'),
      description: Text(message),
      type: ToastificationType.error,
      autoCloseDuration: const Duration(seconds: 2),
    );
  }

  static void warning(String message) {
    toastification.show(
      title: const Text('Warning'),
      description: Text(message),
      type: ToastificationType.warning,
      autoCloseDuration: const Duration(seconds: 2),
    );
  }
}
