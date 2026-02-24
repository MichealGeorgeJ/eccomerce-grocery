import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:koffo/presentation/resources/app_assets.dart';
import 'package:koffo/presentation/resources/app_colors.dart';
import 'package:koffo/presentation/resources/fonts.dart';
import 'package:koffo/presentation/ui/authentication/otp_screen.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final TextEditingController _phoneController = TextEditingController();
  bool _isAgreed = false;

  @override
  void initState() {
    super.initState();
    _phoneController.addListener(() {
      setState(() {
        if (_phoneController.text.length == 10) {
          FocusScope.of(context).unfocus();
        }
      });
    });
  }

  @override
  void dispose() {
    _phoneController.dispose();
    super.dispose();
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
                            'LOGIN / SIGNUP',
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
                            'Join now for seamless shopping experience',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 16.sp,
                              color: AppColors.fashionGreyColor,
                              fontWeight: FontWeight.w400,
                              height: 1.56.sp,
                              fontFamily: AppFonts.jost,
                            ),
                          ),

                          SizedBox(height: 58.h),

                          // Phone Number Label
                          const Align(
                            alignment: Alignment.centerLeft,
                            child: Text(
                              'Phone Number',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                                color: Colors.black,
                              ),
                            ),
                          ),

                          SizedBox(height: 8.h),

                          // Phone Input Field
                          Container(
                            decoration: BoxDecoration(
                              border: Border.all(
                                color: AppColors.fashionGreyColor,
                                width: 0.6.r,
                              ),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Row(
                              children: [
                                // India Flag
                                Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12.0,
                                  ),
                                  child: Image.asset(
                                    AppAssets.flagIcon,
                                    height: 19.33.h,
                                    width: 29.w,
                                    fit: BoxFit.contain,
                                  ),
                                ),

                                // Vertical Divider
                                Container(
                                  width: 1,
                                  height: 24,
                                  color: Colors.grey.shade300,
                                ),

                                // Text Field
                                Expanded(
                                  child: TextField(
                                    controller: _phoneController,
                                    keyboardType: TextInputType.phone,
                                    inputFormatters: [
                                      FilteringTextInputFormatter.digitsOnly,
                                      LengthLimitingTextInputFormatter(10),
                                    ],
                                    onChanged: (value) {
                                      setState(() {});
                                    },
                                    decoration: const InputDecoration(
                                      hintText: 'Enter 10 digit phone number',
                                      hintStyle: TextStyle(
                                        color: Colors.grey,
                                        fontSize: 14,
                                      ),
                                      border: InputBorder.none,
                                      contentPadding: EdgeInsets.symmetric(
                                        horizontal: 16,
                                        vertical: 16,
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),

                          SizedBox(height: 11.h),

                          // Terms & Conditions
                          Row(
                            children: [
                              GestureDetector(
                                onTap: () {
                                  setState(() {
                                    _isAgreed = !_isAgreed;
                                  });
                                },
                                child: Container(
                                  width: 18,
                                  height: 18,
                                  decoration: BoxDecoration(
                                    border: Border.all(
                                      color: _isAgreed
                                          ? AppColors.fashionPrimaryColor
                                          : AppColors.termsBorderColor,
                                      width: 0.74.r,
                                    ),
                                    borderRadius: BorderRadius.circular(3),
                                    color: _isAgreed
                                        ? AppColors.fashionPrimaryColor
                                        : Colors.white,
                                  ),
                                  child: _isAgreed
                                      ? const Icon(
                                          Icons.check,
                                          size: 14,
                                          color: Colors.white,
                                        )
                                      : null,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: RichText(
                                  text: TextSpan(
                                    text: 'I agree a ',
                                    style: TextStyle(
                                      fontSize: 12.sp,
                                      color: AppColors.fashionGreyColor,
                                      fontWeight: FontWeight.w500,
                                      fontFamily: AppFonts.inter,
                                      height: 1.80.sp,
                                    ),
                                    children: [
                                      TextSpan(
                                        text: 'Term of Use and Privacy Policy',
                                        style: TextStyle(
                                          color: AppColors.fashionPrimaryColor,
                                          fontWeight: FontWeight.w500,
                                          fontFamily: AppFonts.inter,
                                          height: 1.80.sp,
                                        ),
                                      ),
                                      const TextSpan(text: '.'),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          ),

                          const SizedBox(height: 24),

                          // GET OTP Button
                          SizedBox(
                            width: double.infinity,
                            child: ElevatedButton(
                              onPressed:
                                  _isAgreed &&
                                      _phoneController.text.length == 10
                                  ? () {
                                      // Handle GET OTP
                                      debugPrint(
                                        'Phone: ${_phoneController.text}',
                                      );
                                      Navigator.pushNamed(
                                        context,
                                        '/otpScreen',
                                        arguments: OtpScreen(
                                          phoneNumber: _phoneController.text,
                                        ),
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
                                'GET OTP',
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

                      // Bottom Section
                      Column(
                        children: [
                          // OR Divider
                          Row(
                            children: [
                              Expanded(
                                child: Divider(
                                  color: AppColors.dividerColor,
                                  thickness: 1.h,
                                ),
                              ),
                              Padding(
                                padding: EdgeInsets.symmetric(
                                  horizontal: 7.0.w,
                                ),
                                child: Text(
                                  'Or',
                                  style: TextStyle(
                                    color: AppColors.headingTextColor,
                                    fontSize: 16.sp,
                                    fontWeight: FontWeight.w400,
                                    height: 1.00.h,
                                  ),
                                ),
                              ),
                              Expanded(
                                child: Divider(
                                  color: AppColors.dividerColor,
                                  thickness: 1.h,
                                ),
                              ),
                            ],
                          ),

                          SizedBox(height: 23.h),

                          // Continue with Google
                          SizedBox(
                            width: double.infinity,
                            child: OutlinedButton.icon(
                              onPressed: () {
                                // Handle Google Sign In
                                debugPrint('Google Sign In');
                              },
                              icon: Image.asset(
                                AppAssets.googleIcon,
                                width: 20.w,
                                height: 20.h,
                              ),
                              label: Text(
                                'Continue With Google',
                                style: TextStyle(
                                  fontSize: 16.sp,
                                  fontWeight: FontWeight.w400,
                                  color: AppColors.blackColor,
                                  height: 1.40.h,
                                ),
                              ),
                              style: OutlinedButton.styleFrom(
                                padding: EdgeInsets.symmetric(vertical: 15.h),
                                side: BorderSide(
                                  color: AppColors.fashionGreyColor,
                                  width: 0.2.r,
                                ),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(6.r),
                                ),
                                backgroundColor: AppColors.whiteColor,
                              ),
                            ),
                          ),

                          SizedBox(height: 15.h),

                          // Continue with Apple
                          SizedBox(
                            width: double.infinity,
                            child: OutlinedButton.icon(
                              onPressed: () {
                                // Handle Apple Sign In
                                debugPrint('Apple Sign In');
                              },
                              icon: Image.asset(
                                AppAssets.appleIcon,
                                width: 20.w,
                                height: 20.h,
                              ),
                              label: Text(
                                'Continue With Apple',
                                style: TextStyle(
                                  fontSize: 16.sp,
                                  fontWeight: FontWeight.w400,
                                  color: AppColors.blackColor,
                                  height: 1.40.h,
                                ),
                              ),
                              style: OutlinedButton.styleFrom(
                                padding: EdgeInsets.symmetric(vertical: 15.h),
                                side: BorderSide(
                                  color: AppColors.fashionGreyColor,
                                  width: 0.2.r,
                                ),
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(6.r),
                                ),
                                backgroundColor: AppColors.whiteColor,
                              ),
                            ),
                          ),

                          SizedBox(height: 40.h),
                        ],
                      ),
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
