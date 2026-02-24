import 'package:flutter/material.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:flutter_svg/svg.dart';
import 'package:koffo/presentation/resources/app_assets.dart';
import 'package:koffo/presentation/resources/app_colors.dart';
import 'package:koffo/presentation/widgets/running_animation.dart';

class CustomAppBarDelegate extends SliverPersistentHeaderDelegate {
  final bool isSearchIconShow;
  final bool isSearch;
  final bool isScrolled;
  final VoidCallback? onPressedDrawer;
  final VoidCallback? onPressedProfile;
  final VoidCallback? onPressedFave;
  final VoidCallback? onPressedBasket;
  final VoidCallback? onPressedSearch;

  CustomAppBarDelegate({
    this.isSearchIconShow = false,
    this.isSearch = false,
    required this.isScrolled,
    this.onPressedDrawer,
    this.onPressedProfile,
    this.onPressedFave,
    this.onPressedBasket,
    this.onPressedSearch,
  });

  @override
  double get minExtent {
    if (isSearch && isScrolled) {
      return 71.h;
    } else if (isSearch && !isScrolled) {
      return 165.h;
    } else {
      return 100.h;
    }
  }

  @override
  double get maxExtent => isSearch ? 165.h : 100.h;

  @override
  Widget build(
    BuildContext context,
    double shrinkOffset,
    bool overlapsContent,
  ) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      color: Colors.white,
      child: Column(
        children: [
          // Top Banner
          AnimatedContainer(
            duration: const Duration(milliseconds: 300),
            height: isScrolled && isSearch ? 0 : 40.h,
            curve: Curves.easeInOut,
            child: AnimatedOpacity(
              duration: const Duration(milliseconds: 200),
              opacity: isScrolled && isSearch ? 0 : 1,
              child: ClipRect(
                child: Container(
                  color: AppColors.fashionPrimaryColor,
                  padding: EdgeInsets.symmetric(vertical: 7.h, horizontal: 5.w),
                  child: RunningRow(
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Row(
                          children: [
                            Text(
                              'Instant ',
                              style: TextStyle(
                                color: AppColors.whiteColor,
                                fontSize: 12.sp,
                                fontWeight: FontWeight.w400,
                                height: 1.00.h,
                              ),
                            ),
                            Text(
                              '30% OFF ',
                              style: TextStyle(
                                color: AppColors.whiteColor,
                                fontSize: 12.sp,
                                fontWeight: FontWeight.w400,
                                height: 1.00.h,
                              ),
                            ),
                            Text(
                              'your first order',
                              style: TextStyle(
                                color: AppColors.whiteColor,
                                fontSize: 12.sp,
                                fontWeight: FontWeight.w400,
                                height: 1.00.h,
                              ),
                            ),
                          ],
                        ),
                        SizedBox(width: 8.w),
                        SvgPicture.asset(
                          AppAssets.starIcon,
                          width: 14.73.w,
                          height: 14.73.h,
                        ),
                        SizedBox(width: 8.w),
                        Text(
                          'Shop now and experience quick doorstep delivery with every order—your comfort is our priority!',
                          style: TextStyle(
                            color: AppColors.whiteColor,
                            fontSize: 12.sp,
                            fontWeight: FontWeight.w400,
                            height: 1.00.h,
                          ),
                          softWrap: false,
                          overflow: TextOverflow.visible,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),

          // Main App Bar
          Expanded(
            child: Container(
              color: AppColors.whiteColor,
              padding: EdgeInsets.only(
                left: 14.w,
                right: 14.w,
                top: isScrolled
                    ? 2.h
                    : isSearch
                    ? 12.h
                    : 12.h,
                bottom: isScrolled
                    ? 0.h
                    : isSearch
                    ? 7.h
                    : 7.h,
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  // First Row: Menu, Logo, Icons (only show when isSearch is false)
                  if (!isSearch || isSearch && !isScrolled)
                    AnimatedOpacity(
                      duration: const Duration(milliseconds: 200),
                      opacity: 1,
                      child: SizedBox(
                        height: 40.h,
                        child: Row(
                          children: [
                            GestureDetector(
                              onTap: onPressedDrawer,
                              child: SvgPicture.asset(
                                AppAssets.drawerIcon,
                                width: 24.w,
                                height: 24.h,
                              ),
                            ),
                            SizedBox(width: 12.w),
                            Image.asset(
                              AppAssets.appLogo,
                              height: 25.95.h,
                              width: 96.w,
                              fit: BoxFit.contain,
                            ),
                            const Spacer(),
                            if (isSearchIconShow)
                              GestureDetector(
                                onTap: onPressedSearch,
                                child: SvgPicture.asset(
                                  AppAssets.searchIcon,
                                  width: 24.w,
                                  height: 24.h,
                                  colorFilter: ColorFilter.mode(
                                    AppColors.blackColor,
                                    BlendMode.srcIn,
                                  ),
                                ),
                              ),
                            SizedBox(width: 12.w),
                            GestureDetector(
                              onTap: onPressedProfile,
                              child: SvgPicture.asset(
                                AppAssets.profileIcon,
                                width: 24.w,
                                height: 24.h,
                                colorFilter: ColorFilter.mode(
                                  AppColors.blackColor,
                                  BlendMode.srcIn,
                                ),
                              ),
                            ),
                            SizedBox(width: 12.w),
                            GestureDetector(
                              onTap: onPressedFave,
                              child: SvgPicture.asset(
                                AppAssets.faveIcon,
                                width: 24.w,
                                height: 24.h,
                                colorFilter: ColorFilter.mode(
                                  AppColors.blackColor,
                                  BlendMode.srcIn,
                                ),
                              ),
                            ),
                            SizedBox(width: 12.w),
                            GestureDetector(
                              onTap: onPressedBasket,
                              child: Container(
                                height: 46.h,
                                width: 46.w,
                                padding: EdgeInsets.all(8.r),
                                decoration: BoxDecoration(
                                  color: AppColors.termsBorderColor,
                                  borderRadius: BorderRadius.circular(8.r),
                                ),
                                child: SvgPicture.asset(
                                  AppAssets.basketIcon,
                                  width: 24.w,
                                  height: 24.h,
                                  colorFilter: ColorFilter.mode(
                                    AppColors.whiteColor,
                                    BlendMode.srcIn,
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                  // Regular Search Bar (visible when isSearch is true and NOT scrolled)
                  if (isSearch && !isScrolled)
                    AnimatedOpacity(
                      duration: const Duration(milliseconds: 200),
                      opacity: 1,
                      child: Container(
                        height: 46.h,
                        margin: EdgeInsets.only(top: 8.h, bottom: 8.h),
                        decoration: BoxDecoration(
                          color: AppColors.searchBackgroundColor,
                          borderRadius: BorderRadius.circular(8.r),
                          border: Border.all(
                            color: AppColors.dividerColor,
                            width: 1.w,
                          ),
                        ),
                        child: Row(
                          children: [
                            Padding(
                              padding: EdgeInsets.symmetric(horizontal: 12.w),
                              child: SvgPicture.asset(
                                AppAssets.searchIcon,
                                width: 18.w,
                                height: 18.h,
                                colorFilter: ColorFilter.mode(
                                  AppColors.blackColor,
                                  BlendMode.srcIn,
                                ),
                              ),
                            ),
                            Expanded(
                              child: TextField(
                                decoration: InputDecoration(
                                  hintText: 'Search products "Tshirt"',
                                  hintStyle: TextStyle(
                                    color: AppColors.fashionGreyColor,
                                    fontSize: 16.sp,
                                    height: 1.00.h,
                                  ),
                                  border: InputBorder.none,
                                  contentPadding: EdgeInsets.zero,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                  // Compact Search Bar (visible when isSearch is true AND scrolled)
                  if (isSearch && isScrolled)
                    AnimatedOpacity(
                      duration: const Duration(milliseconds: 300),
                      opacity: 1,
                      child: Row(
                        children: [
                          Expanded(
                            child: Container(
                              height: 46.h,
                              margin: EdgeInsets.only(top: 8.h, bottom: 8.h),
                              decoration: BoxDecoration(
                                color: AppColors.searchBackgroundColor,
                                borderRadius: BorderRadius.circular(8.r),
                                border: Border.all(
                                  color: AppColors.dividerColor,
                                  width: 1.w,
                                ),
                              ),
                              child: Row(
                                children: [
                                  Padding(
                                    padding: EdgeInsets.symmetric(
                                      horizontal: 12.w,
                                    ),
                                    child: GestureDetector(
                                      onTap: onPressedDrawer,
                                      child: SvgPicture.asset(
                                        AppAssets.drawerIcon,
                                        width: 18.w,
                                        height: 18.h,
                                      ),
                                    ),
                                  ),
                                  Expanded(
                                    child: TextField(
                                      decoration: InputDecoration(
                                        hintText: 'Search products "Tshirt"',
                                        hintStyle: TextStyle(
                                          color: AppColors.fashionGreyColor,
                                          fontSize: 16.sp,
                                          height: 1.00.h,
                                        ),
                                        border: InputBorder.none,
                                        contentPadding: EdgeInsets.zero,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          GestureDetector(
                            onTap: onPressedProfile,
                            child: Padding(
                              padding: EdgeInsets.symmetric(horizontal: 8.w),
                              child: SvgPicture.asset(
                                AppAssets.profileIcon,
                                width: 20.w,
                                height: 20.h,
                                colorFilter: ColorFilter.mode(
                                  AppColors.blackColor,
                                  BlendMode.srcIn,
                                ),
                              ),
                            ),
                          ),
                          GestureDetector(
                            onTap: onPressedFave,
                            child: Padding(
                              padding: EdgeInsets.symmetric(horizontal: 8.w),
                              child: SvgPicture.asset(
                                AppAssets.faveIcon,
                                width: 20.w,
                                height: 20.h,
                                colorFilter: ColorFilter.mode(
                                  AppColors.blackColor,
                                  BlendMode.srcIn,
                                ),
                              ),
                            ),
                          ),
                          GestureDetector(
                            onTap: onPressedBasket,
                            child: Padding(
                              padding: EdgeInsets.only(left: 8.w, right: 12.w),
                              child: Container(
                                height: 46.h,
                                width: 46.w,
                                padding: EdgeInsets.all(8.r),
                                decoration: BoxDecoration(
                                  color: AppColors.termsBorderColor,
                                  borderRadius: BorderRadius.circular(8.r),
                                ),
                                child: SvgPicture.asset(
                                  AppAssets.basketIcon,
                                  width: 24.w,
                                  height: 24.h,
                                  colorFilter: ColorFilter.mode(
                                    AppColors.whiteColor,
                                    BlendMode.srcIn,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  @override
  bool shouldRebuild(CustomAppBarDelegate oldDelegate) {
    return oldDelegate.isScrolled != isScrolled ||
        oldDelegate.isSearch != isSearch ||
        oldDelegate.isSearchIconShow != isSearchIconShow;
  }
}
