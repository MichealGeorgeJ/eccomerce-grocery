import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:koffo/presentation/resources/app_colors.dart';

class CustomTextField extends StatefulWidget {
  final TextEditingController? controller;
  final String? hintText;
  final String labelText;
  final bool enabled;
  final bool readOnly;
  final FocusNode? focusNode;
  final bool isEmailField;
  final bool isPhoneField;
  final bool isPasswordField;
  final bool isPanField;
  final bool isGstField;
  final bool isAadharField;
  final bool isAccountField;
  final bool isAccountFieldVisible;
  final bool isIfscField;
  final bool isFeedbackField;
  final bool isCardField;
  final bool isDecimalField;
  final bool isIntegerField;
  final Widget? prefixIcon;
  final Widget? suffixIcon;
  final VoidCallback? onSuffixIconTap;
  final TextInputAction? textInputAction;
  final int? maxLines;
  final int? maxLength;
  final MaxLengthEnforcement? maxLengthEnforcement;
  final VoidCallback? onEditingComplete;

  const CustomTextField({
    super.key,
    this.controller,
    this.hintText,
    required this.labelText,
    this.enabled = true,
    this.readOnly = false,
    this.focusNode,
    this.isEmailField = false,
    this.isPhoneField = false,
    this.isPasswordField = false,
    this.isPanField = false,
    this.isGstField = false,
    this.isAadharField = false,
    this.isAccountField = false,
    this.isAccountFieldVisible = false,
    this.isIfscField = false,
    this.isFeedbackField = false,
    this.isCardField = false,
    this.isDecimalField = false,
    this.isIntegerField = false,
    this.prefixIcon,
    this.suffixIcon,
    this.onSuffixIconTap,
    this.textInputAction,
    this.maxLines,
    this.maxLength,
    this.maxLengthEnforcement,
    this.onEditingComplete,
  });

  @override
  State<CustomTextField> createState() => _CustomTextFieldState();
}

class _CustomTextFieldState extends State<CustomTextField> {
  bool isEmpty = true;
  bool _isPasswordVisible = false;
  bool _isAccountField = false;

  @override
  void initState() {
    super.initState();
    if (widget.controller != null && widget.controller!.text.isNotEmpty) {
      isEmpty = false;
    }
    widget.controller?.addListener(() {
      setState(() {
        isEmpty = widget.controller!.text.isEmpty;
      });
    });
  }

  Widget? _buildPrefixIcon() {
    if (widget.prefixIcon != null) {
      return widget.prefixIcon;
    }
    return null;
  }

  Widget? _buildSuffixIcon() {
    if (widget.isPasswordField) {
      return GestureDetector(
        onTap: () {
          setState(() {
            _isPasswordVisible = !_isPasswordVisible;
          });
        },
        child: Icon(
          _isPasswordVisible ? Icons.visibility : Icons.visibility_off,
          color: _isPasswordVisible
              ? AppColors.headingTextColor
              : AppColors.fashionGreyColor,
          size: 20,
        ),
      );
    } else if (widget.isAccountFieldVisible) {
      return GestureDetector(
        onTap: () {
          setState(() {
            _isAccountField = !_isAccountField;
          });
        },
        child: Icon(
          _isAccountField ? Icons.visibility : Icons.visibility_off,
          color: _isAccountField
              ? AppColors.headingTextColor
              : AppColors.fashionGreyColor,
          size: 20,
        ),
      );
    } else if (widget.suffixIcon != null) {
      return GestureDetector(
        onTap: widget.onSuffixIconTap,
        child: widget.suffixIcon,
      );
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: widget.controller,
      focusNode: widget.focusNode,
      keyboardType: widget.isEmailField
          ? TextInputType.emailAddress
          : widget.isPhoneField || widget.isIntegerField
          ? TextInputType.number
          : widget.isDecimalField
          ? const TextInputType.numberWithOptions(decimal: true)
          : widget.isPanField || widget.isGstField || widget.isIfscField
          ? TextInputType.text
          : widget.isAadharField || widget.isAccountField || widget.isCardField
          ? TextInputType.number
          : widget.isFeedbackField
          ? TextInputType.multiline
          : TextInputType.text,
      cursorColor: AppColors.blackColor,
      enabled: widget.enabled,
      readOnly: widget.readOnly,
      textCapitalization: widget.isPanField || widget.isIfscField
          ? TextCapitalization.characters
          : TextCapitalization.sentences,
      obscureText:
          (widget.isPasswordField && !_isPasswordVisible) ||
          (widget.isAccountFieldVisible && !_isAccountField),
      textInputAction: widget.textInputAction,
      onEditingComplete: widget.onEditingComplete,
      maxLines: widget.isFeedbackField ? widget.maxLines ?? 8 : 1,
      maxLength: widget.isFeedbackField ? widget.maxLength ?? 10000 : null,
      maxLengthEnforcement: widget.isFeedbackField
          ? widget.maxLengthEnforcement ?? MaxLengthEnforcement.enforced
          : null,
      inputFormatters: widget.isEmailField
          ? [
              FilteringTextInputFormatter.singleLineFormatter,
              LengthLimitingTextInputFormatter(30),
            ]
          : widget.isPhoneField
          ? [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(10),
            ]
          : widget.isIntegerField
          ? [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(10),
            ]
          : widget.isDecimalField
          ? [
              FilteringTextInputFormatter.allow(RegExp(r'^-?\d*\.?\d*')),
              LengthLimitingTextInputFormatter(15),
            ]
          : widget.isPasswordField
          ? [
              FilteringTextInputFormatter.singleLineFormatter,
              LengthLimitingTextInputFormatter(20),
            ]
          : widget.isPanField
          ? [
              FilteringTextInputFormatter.singleLineFormatter,
              LengthLimitingTextInputFormatter(10),
              UpperCaseTextFormatter(),
            ]
          : widget.isGstField
          ? [
              FilteringTextInputFormatter.singleLineFormatter,
              LengthLimitingTextInputFormatter(15),
              UpperCaseTextFormatter(),
            ]
          : widget.isAadharField
          ? [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(12),
            ]
          : widget.isAccountField
          ? [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(16),
            ]
          : widget.isIfscField
          ? [
              FilteringTextInputFormatter.singleLineFormatter,
              UpperCaseTextFormatter(),
              LengthLimitingTextInputFormatter(11),
            ]
          : widget.isFeedbackField
          ? [LengthLimitingTextInputFormatter(widget.maxLength ?? 10000)]
          : widget.isCardField
          ? [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(4),
            ]
          : [
              FilteringTextInputFormatter.singleLineFormatter,
              LengthLimitingTextInputFormatter(60),
            ],
      validator: (value) {
        if (value == null || value.isEmpty) {
          if (widget.isEmailField) {
            return 'Please enter your email address';
          } else if (widget.isPhoneField) {
            return 'Please enter your mobile number';
          } else if (widget.isPasswordField) {
            return 'Please enter your password';
          } else {
            return 'Please enter your ${widget.labelText.toLowerCase()}';
          }
        }
        if (widget.isPhoneField && !RegExp(r'^\d{10}$').hasMatch(value)) {
          return 'Please enter a valid 10-digit mobile number';
        }
        if (widget.isPasswordField && value.length < 6) {
          return 'Password must be at least 6 characters';
        }
        if (widget.isAccountField && value.isNotEmpty) {
          int length = value.length;
          if (length < 10 || length > 16) {
            return 'Bank Account Number must be 10-16 digits';
          }
        }
        if (widget.isIfscField && value.isNotEmpty) {
          if (!RegExp(r'^[A-Z]{4}0[A-Z0-9]{6}$').hasMatch(value)) {
            return 'Invalid IFSC code';
          }
        }
        if (widget.isPanField && value.isNotEmpty) {
          if (!RegExp(r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$').hasMatch(value)) {
            return 'Invalid PAN format';
          }
        }
        if (widget.isGstField && value.isNotEmpty) {
          if (!RegExp(
            r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$',
          ).hasMatch(value)) {
            return 'Invalid GST format';
          }
        }
        if (widget.isCardField && value.isNotEmpty) {
          if (!RegExp(r'^\d{4}$').hasMatch(value)) {
            return 'Invalid card number';
          }
        }
        return null;
      },
      style: const TextStyle(
        fontSize: 16,
        color: AppColors.blackColor,
        fontWeight: FontWeight.w600,
      ),
      decoration: InputDecoration(
        labelText: widget.labelText,
        labelStyle: TextStyle(
          color: isEmpty
              ? AppColors.headingTextColor
              : AppColors.fashionGreyColor,
          fontSize: 14,
          fontWeight: FontWeight.w400,
        ),
        hintText: widget.hintText,
        hintStyle: TextStyle(
          color: AppColors.fashionGreyColor,
          fontSize: 16,
          fontWeight: FontWeight.w500,
        ),
        prefixIcon: _buildPrefixIcon(),
        suffixIcon: _buildSuffixIcon(),
        filled: true,
        fillColor: AppColors.whiteColor,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: AppColors.headingTextColor, width: 1),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(
            color: isEmpty
                ? AppColors.termsBorderColor
                : AppColors.fashionPrimaryColor,
            width: 1,
          ),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(
            color: AppColors.fashionPrimaryColor,
            width: 1,
          ),
        ),
        contentPadding: const EdgeInsets.symmetric(
          vertical: 14,
          horizontal: 16,
        ),
      ),
    );
  }
}

class UpperCaseTextFormatter extends TextInputFormatter {
  @override
  TextEditingValue formatEditUpdate(
    TextEditingValue oldValue,
    TextEditingValue newValue,
  ) {
    return newValue.copyWith(
      text: newValue.text.toUpperCase(),
      selection: newValue.selection,
    );
  }
}
