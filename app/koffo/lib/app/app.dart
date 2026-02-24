import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:koffo/core/network/interceptor.dart';
import 'package:koffo/presentation/resources/app_colors.dart';
import 'package:koffo/presentation/resources/app_routes.dart';
import 'package:koffo/presentation/resources/fonts.dart';
import 'package:toastification/toastification.dart';

final GlobalKey<ScaffoldMessengerState> scaffoldMessengerKey = GlobalKey<ScaffoldMessengerState>();

class App extends ConsumerStatefulWidget {
  const App({super.key});

  @override
  ConsumerState<App> createState() => _AppState();
}

class _AppState extends ConsumerState<App> {
  @override
  Widget build(BuildContext context) {
    return ScreenUtilInit(
      designSize: const Size(375, 812),
      minTextAdapt: true,
      splitScreenMode: true,
      builder: (context, child) => ToastificationWrapper(
        child: MaterialApp(
          navigatorKey: NavigationService.navigatorKey,
          scaffoldMessengerKey: scaffoldMessengerKey,
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(
              context,
            ).copyWith(textScaler: const TextScaler.linear(0.9)),
            child: child!,
          ),
          debugShowCheckedModeBanner: false,
          title: 'Koffo App',
          onGenerateRoute: Routes.generateRoute,
          initialRoute: Routes.splashScreen,
          theme: ThemeData(
            fontFamily: AppFonts.jost,
            primaryColor: AppColors.headingTextColor,
            secondaryHeaderColor: AppColors.blackColor,
            scaffoldBackgroundColor: AppColors.whiteColor,
            useMaterial3: true,
          ),
        ),
      ),
    );
  }
}
