import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:koffo/presentation/resources/app_colors.dart';
import 'package:pinput/pinput.dart';

Widget buildPinOtpField(
  BuildContext context,
  FocusNode focusNode,
  TextEditingController controller, {
  String? Function(String?)? validator,
  Function(String)? onChanged,
  TextEditingController? otherController,
  int length = 6,
  bool isplaceHolder = false,
  bool enabled = true,
  bool hasError = false,
  bool hasBorder = false,
}) {
  // Define the default pin theme (empty fields) - bottom border only
  final defaultPinTheme = PinTheme(
    width: 51.w,
    height: 51.h,
    textStyle: TextStyle(
      fontSize: 28.sp,
      color: AppColors.blackColor,
      fontWeight: FontWeight.w400,
    ),
    decoration: BoxDecoration(
      color: Colors.white,
      border: Border.all(color: AppColors.fashionGreyColor, width: 0.2.w),
      borderRadius: BorderRadius.circular(6.r),
      boxShadow: [
        BoxShadow(
          offset: Offset(0, 1),
          color: AppColors.shadowColor.withValues(alpha: 0.25),
          blurRadius: 2,
        ),
      ],
    ),
  );

  // Define the focused pin theme (active field with cursor) - full border
  final focusedPinTheme = defaultPinTheme.copyDecorationWith(
    color: Colors.white,
    border: Border.all(color: AppColors.fashionPrimaryColor, width: 0.8.w),
    borderRadius: BorderRadius.circular(6.r),
    boxShadow: [
      BoxShadow(
        offset: Offset(0, 1),
        color: AppColors.shadowColor.withValues(alpha: 0.25),
        blurRadius: 2,
      ),
    ],
  );

  // Define the submitted pin theme (filled fields with dot) - full border
  final submittedPinTheme = defaultPinTheme.copyWith(
    decoration: defaultPinTheme.decoration?.copyWith(
      color: Colors.white,
      border: Border.all(color: AppColors.fashionGreyColor, width: 0.8.w),
      borderRadius: BorderRadius.circular(6.r),
      boxShadow: [
        BoxShadow(
          offset: Offset(0, 1),
          color: AppColors.shadowColor.withValues(alpha: 0.25),
          blurRadius: 2,
        ),
      ],
    ),
  );

  // Define error pin theme
  final errorPinTheme = defaultPinTheme.copyDecorationWith(
    color: Colors.white,
    border: Border.all(color: AppColors.errorColor, width: 0.8.w),
    borderRadius: BorderRadius.circular(6.r),
    boxShadow: [
      BoxShadow(
        offset: Offset(0, 1),
        color: AppColors.shadowColor.withValues(alpha: 0.25),
        blurRadius: 2,
      ),
    ],
  );

  return Pinput(
    obscureText: isplaceHolder,
    obscuringCharacter: '●',
    controller: controller,
    focusNode: focusNode,
    length: length,
    enabled: enabled,
    autofocus: true,
    keyboardType: TextInputType.number,
    separatorBuilder: (index) => SizedBox(width: 12.w),
    defaultPinTheme: defaultPinTheme,
    focusedPinTheme: focusedPinTheme,
    submittedPinTheme: submittedPinTheme,
    errorPinTheme: hasError ? errorPinTheme : null,
    pinputAutovalidateMode: PinputAutovalidateMode.onSubmit,
    showCursor: true,
    cursor: Container(
      width: 2.w,
      height: 20.h,
      color: enabled
          ? AppColors.fashionPrimaryColor
          : AppColors.fashionGreyColor,
    ),
    onChanged: (value) {
      if (onChanged != null) {
        onChanged(value);
      }
      if (otherController != null) {
        (context as Element).markNeedsBuild();
      }
    },
    onCompleted: (value) {
      if (onChanged != null) {
        onChanged(value);
      }
    },
    validator: validator,
    hapticFeedbackType: HapticFeedbackType.lightImpact,
    closeKeyboardWhenCompleted: false,
  );
}
