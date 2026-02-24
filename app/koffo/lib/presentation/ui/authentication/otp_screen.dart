import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_svg/svg.dart';
import 'package:koffo/core/constants/toast.dart';
import 'package:koffo/presentation/resources/app_assets.dart';
import 'package:koffo/presentation/resources/app_colors.dart';
import 'package:koffo/presentation/resources/fonts.dart';
import 'package:koffo/presentation/ui/authentication/widgets/pin_textfield.dart';
import 'package:koffo/presentation/ui/home/home_screen.dart';
import 'package:sms_autofill/sms_autofill.dart';

class OtpScreen extends ConsumerStatefulWidget {
  final String phoneNumber;
  const OtpScreen({super.key, required this.phoneNumber});

  @override
  ConsumerState<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends ConsumerState<OtpScreen> {
  final otpController = TextEditingController();
  final otpFocusNode = FocusNode();
  bool isButtonEnabled = false;
  bool _isDisposed = false;

  // Timer variables - CHANGED: Start at 60 seconds
  Timer? _timer;
  int _resendCountdown = 60;
  bool _canResend = false;

  // SMS autofill
  StreamSubscription? _smsSubscription;

  @override
  void initState() {
    super.initState();
    otpController.addListener(_validateOtp);
    _startResendTimer();

    // Initialize SMS autofill
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _initializeSmsAutofill();
    });

    otpController.addListener(() {
      setState(() {
        if (otpController.text.length == 6) {
          FocusScope.of(context).unfocus();
        }
      });
    });
  }

  Future<void> _initializeSmsAutofill() async {
    if (_isDisposed) return;

    try {
      await SmsAutoFill().listenForCode();
      _smsSubscription = SmsAutoFill().code.listen((code) {
        if (!_isDisposed && mounted && code.isNotEmpty) {
          _handleSmsCode(code);
        }
      });
    } catch (e) {
      debugPrint("SMS autofill initialization error: $e");
    }
  }

  void _handleSmsCode(String smsCode) {
    if (_isDisposed || !mounted) return;

    String extractedOtp = _extractOtpFromMessage(smsCode);
    if (extractedOtp.isNotEmpty && extractedOtp.length == 6) {
      if (mounted && !_isDisposed) {
        setState(() {
          otpController.text = extractedOtp;
          isButtonEnabled = true;
        });

        // Unfocus the text field after autofill
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted && !_isDisposed) {
            FocusScope.of(context).unfocus();
          }
        });
      }
    } else {
      if (mounted && !_isDisposed) {
        AppToast.error(
          extractedOtp.isEmpty
              ? 'Could not extract OTP. Please enter manually.'
              : 'Invalid OTP format. Please enter manually.',
        );
      }
    }
  }

  String _extractOtpFromMessage(String message) {
    // Multiple regex patterns to match different OTP formats
    List<RegExp> patterns = [
      RegExp(
        r'(?:OTP|Code|Verification)\s*(?:is|:|-)?\s*(\d{6})',
        caseSensitive: false,
      ),
      RegExp(
        r'(\d{6})\s*(?:is|-)?\s*(?:your|the)?\s*(?:OTP|Code|Verification)',
        caseSensitive: false,
      ),
      RegExp(r'(?:use|enter)\s*(\d{6})\s*(?:to|for)', caseSensitive: false),
      RegExp(
        r'(?:verification|confirm|auth)\s*(?:code|number)\s*(?:is|:|-)?\s*(\d{6})',
        caseSensitive: false,
      ),
      RegExp(r'(\d{6})\s*-\s*(?:your|verification|code)', caseSensitive: false),
      RegExp(r'(?:^|\s)(\d{6})(?:\s|$)', caseSensitive: false),
      RegExp(r'\b(\d{6})\b'),
    ];

    for (var pattern in patterns) {
      Match? match = pattern.firstMatch(message);
      if (match != null && match.group(1) != null) {
        return match.group(1)!;
      }
    }
    return '';
  }

  void _validateOtp() {
    if (_isDisposed || !mounted) return;

    setState(() {
      isButtonEnabled = otpController.text.length == 6;
    });
  }

  void _startResendTimer() {
    if (_isDisposed) return;

    setState(() {
      _resendCountdown = 60; // CHANGED: Start at 60 seconds
      _canResend = false;
    });

    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (_isDisposed || !mounted) {
        timer.cancel();
        return;
      }

      setState(() {
        if (_resendCountdown > 0) {
          _resendCountdown--;
        } else {
          _canResend = true;
          timer.cancel();
        }
      });
    });
  }

  Future<void> _resendOtp() async {
    if (!_canResend || _isDisposed || !mounted) return;

    // Show loading toast
    AppToast.success('Resending OTP...');

    // Call your API to resend OTP here
    // await ref
    //     .read(authNotifierProvider.notifier)
    //     .sendOtp(widget.mobileNo, widget.otpId);
    // final authState = ref.read(authNotifierProvider);

    // Simulate resend OTP API call
    await Future.delayed(const Duration(milliseconds: 500));

    // Clear the OTP field
    if (mounted && !_isDisposed) {
      otpController.clear();

      // Restart SMS listener
      await _restartSmsListener();

      // Show success message
      AppToast.success('OTP has been resent successfully');
      // if (authState.error != null) {
      //   AppToast.error(authState.error ?? 'Something went wrong');
      //   return;
      // }
    }

    // Restart timer
    _startResendTimer();
  }

  Future<void> _restartSmsListener() async {
    if (_isDisposed) return;

    try {
      await _smsSubscription?.cancel();
      await SmsAutoFill().unregisterListener();
      await Future.delayed(const Duration(milliseconds: 500));

      if (_isDisposed || !mounted) return;

      _smsSubscription = SmsAutoFill().code.listen((code) {
        if (!_isDisposed && mounted && code.isNotEmpty) {
          _handleSmsCode(code);
        }
      });
      await SmsAutoFill().listenForCode();
    } catch (e) {
      debugPrint("Error restarting SMS listener: $e");
    }
  }

  @override
  void dispose() {
    _isDisposed = true;
    _timer?.cancel();
    _smsSubscription?.cancel();
    SmsAutoFill().unregisterListener();
    otpController.removeListener(_validateOtp);
    otpController.dispose();
    otpFocusNode.dispose();
    super.dispose();
  }

  @override
  void codeUpdated() {
    if (mounted && !_isDisposed) {
      _validateOtp();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      resizeToAvoidBottomInset: false,
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            return SingleChildScrollView(
              padding: EdgeInsets.symmetric(horizontal: 18.w),
              child: ConstrainedBox(
                constraints: BoxConstraints(minHeight: constraints.maxHeight),
                child: IntrinsicHeight(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      SizedBox(height: 7.h),
                      // Top Section
                      Column(
                        children: [
                          // Logo
                          Center(
                            child: Image.asset(
                              AppAssets.appLogo,
                              height: 44.h,
                              width: 162.w,
                              fit: BoxFit.contain,
                            ),
                          ),

                          SizedBox(height: 50.h),

                          // Title
                          Text(
                            'OTP VERIFICATION',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 22.sp,
                              fontWeight: FontWeight.w700,
                              color: AppColors.headingTextColor,
                              height: 1.56.sp,
                            ),
                          ),

                          SizedBox(height: 3.h),

                          // Subtitle
                          Text(
                            '+91 ${widget.phoneNumber}',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 16.sp,
                              color: AppColors.fashionGreyColor,
                              fontWeight: FontWeight.w400,
                              height: 1.56.sp,
                              fontFamily: AppFonts.jost,
                            ),
                          ),

                          SizedBox(height: 18.h),

                          GestureDetector(
                            onTap: () {
                              // Handle edit phone number
                              Navigator.pop(context);
                            },
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                SvgPicture.asset(
                                  AppAssets.editIcon,
                                  height: 16.h,
                                  width: 16.w,
                                  colorFilter: ColorFilter.mode(
                                    AppColors.fashionPrimaryColor,
                                    BlendMode.srcIn,
                                  ),
                                ),
                                SizedBox(width: 6.w),
                                Text(
                                  'Edit phone number',
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    fontSize: 16.sp,
                                    color: AppColors.fashionPrimaryColor,
                                    fontWeight: FontWeight.w400,
                                    height: 1.56.sp,
                                    fontFamily: AppFonts.jost,
                                  ),
                                ),
                              ],
                            ),
                          ),

                          SizedBox(height: 59.h),

                          buildPinOtpField(
                            context,
                            otpFocusNode,
                            otpController,
                            isplaceHolder: false,
                            validator: (value) {
                              if (value == null || value.isEmpty) {
                                return 'OTP is required';
                              }
                              if (value.length != 6 ||
                                  !RegExp(r'^\d{6}$').hasMatch(value)) {
                                return 'Enter a valid 6-digit OTP';
                              }
                              return null;
                            },
                          ),

                          SizedBox(height: 53.h),

                          // FIXED: Resend OTP section
                          Center(
                            child: GestureDetector(
                              onTap: _canResend ? _resendOtp : null,
                              child: Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  SvgPicture.asset(
                                    AppAssets.reloadIcon,
                                    height: 22.h,
                                    width: 22.w,
                                    colorFilter: ColorFilter.mode(
                                      AppColors.fashionGreyColor,
                                      BlendMode.srcIn,
                                    ),
                                  ),
                                  SizedBox(width: 6.w),
                                  Text(
                                    'Resend OTP',
                                    style: TextStyle(
                                      fontWeight: FontWeight.w400,
                                      fontSize: 18.sp,
                                      height: 1.56.h,
                                      color: AppColors.fashionGreyColor,
                                    ),
                                  ),
                                  // FIXED: Show countdown when CAN'T resend
                                  if (!_canResend) ...[
                                    SizedBox(width: 6.w),
                                    Text(
                                      '$_resendCountdown Secs',
                                      style: TextStyle(
                                        fontWeight: FontWeight.w400,
                                        fontSize: 18.sp,
                                        height: 1.56.h,
                                        color: AppColors.fashionPrimaryColor,
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ),

                          SizedBox(height: 37.h),

                          // SUBMIT Button
                          SizedBox(
                            width: double.infinity,
                            child: ElevatedButton(
                              onPressed: isButtonEnabled
                                  ? () {
                                      // Handle OTP verification
                                      debugPrint('OTP: ${otpController.text}');
                                      // Call your verify OTP method here
                                      Navigator.pushNamed(
                                        context,
                                        '/homeScreen',
                                        arguments: HomeScreen(),
                                      );
                                    }
                                  : null,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: AppColors.fashionPrimaryColor,
                                disabledBackgroundColor: AppColors
                                    .fashionPrimaryColor
                                    .withValues(alpha: 0.5),
                                foregroundColor: Colors.white,
                                padding: EdgeInsets.symmetric(vertical: 11.h),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(4.r),
                                ),
                                elevation: 0,
                              ),
                              child: Text(
                                'SUBMIT',
                                style: TextStyle(
                                  fontSize: 18.sp,
                                  fontWeight: FontWeight.w500,
                                  height: 1.56.sp,
                                  color: AppColors.whiteColor,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),

                      // This replaces Spacer() - pushes content to bottom
                      const Expanded(child: SizedBox()),
                    ],
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}
