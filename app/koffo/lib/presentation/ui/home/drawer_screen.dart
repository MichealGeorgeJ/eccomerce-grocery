import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_svg/svg.dart';
import 'package:koffo/presentation/resources/app_assets.dart';
import 'package:koffo/presentation/resources/app_colors.dart';

class CustomDrawer extends StatefulWidget {
  final VoidCallback onClose;

  const CustomDrawer({super.key, required this.onClose});

  @override
  State<CustomDrawer> createState() => _CustomDrawerState();
}

class _CustomDrawerState extends State<CustomDrawer> {
  String? expandedSection;

  final Map<String, List<String>> menuItems = {
    'WOMEN': ['Dresses', 'Tops', 'Shirts', 'Pants', 'Jeans', 'Skirts'],
    'MEN': ['Shirts', 'T-Shirts', 'Pants', 'Jeans', 'Jackets', 'Suits'],
    'KIDS': ['Boys', 'Girls', 'Toddlers', 'Infants'],
    'LUXE': ['Designer Collection', 'Premium Line', 'Limited Edition'],
  };

  void toggleSection(String section) {
    setState(() {
      expandedSection = expandedSection == section ? null : section;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 301.w,
      color: Colors.white,
      child: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header with logo and close button
            Padding(
              padding: EdgeInsets.only(left: 16.w, right: 16.w, top: 30.h),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Image.asset(
                    AppAssets.appLogo,
                    height: 25.95.h,
                    width: 96.w,
                    fit: BoxFit.contain,
                  ),
                  IconButton(
                    icon: SvgPicture.asset(
                      AppAssets.cancelIcon,
                      width: 24.w,
                      height: 24.h,
                    ),
                    onPressed: widget.onClose,
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                  ),
                ],
              ),
            ),
            SizedBox(height: 39.05.h),
            // Menu items
            Expanded(
              child: ListView(
                padding: EdgeInsets.zero,
                children: [
                  ...menuItems.keys.map((section) => _buildMenuItem(section)),
                  _buildSimpleMenuItem('Find Store'),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildMenuItem(String title) {
    final isExpanded = expandedSection == title;
    final items = menuItems[title] ?? [];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        InkWell(
          onTap: () => toggleSection(title),
          child: Padding(
            padding: EdgeInsets.only(left: 16.w, right: 16.w, bottom: 12.h),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    fontSize: 16.sp,
                    fontWeight: FontWeight.w500,
                    height: 1.00.h,
                    color: AppColors.blackColor,
                  ),
                ),
                Icon(
                  isExpanded
                      ? Icons.keyboard_arrow_up
                      : Icons.keyboard_arrow_down,
                  size: 24.sp,
                ),
              ],
            ),
          ),
        ),
        AnimatedCrossFade(
          firstChild: const SizedBox.shrink(),
          secondChild: Container(
            color: AppColors.whiteColor,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: items.map((item) => _buildSubMenuItem(item)).toList(),
            ),
          ),
          crossFadeState: isExpanded
              ? CrossFadeState.showSecond
              : CrossFadeState.showFirst,
          duration: const Duration(milliseconds: 200),
        ),
      ],
    );
  }

  Widget _buildSubMenuItem(String title) {
    return GestureDetector(
      onTap: () {
        // Handle sub-item tap
      },
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
        child: Text(
          title,
          style: TextStyle(
            fontSize: 16.sp,
            fontWeight: FontWeight.w400,
            height: 1.00.h,
            color: AppColors.fashionGreyColor,
          ),
        ),
      ),
    );
  }

  Widget _buildSimpleMenuItem(String title) {
    return Column(
      children: [
        InkWell(
          onTap: () {
            // Handle tap
          },
          child: Padding(
            padding: EdgeInsets.symmetric(horizontal: 16.w),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    SvgPicture.asset(
                      AppAssets.storeIcon,
                      width: 18.w,
                      height: 18.h,
                    ),
                    SizedBox(width: 10.w),
                    Text(
                      title,
                      style: TextStyle(
                        fontSize: 16.sp,
                        fontWeight: FontWeight.w400,
                        height: 1.00.h,
                        color: AppColors.blackColor,
                      ),
                    ),
                  ],
                ),
                Icon(Icons.keyboard_arrow_down, size: 24.sp),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
