import 'package:card_swiper/card_swiper.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:koffo/presentation/resources/app_assets.dart';
import 'package:koffo/presentation/resources/app_colors.dart';
import 'package:koffo/presentation/ui/home/drawer_screen.dart';
import 'package:koffo/presentation/widgets/custom_appbar.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen>
    with SingleTickerProviderStateMixin {
  final ScrollController _scrollController = ScrollController();
  bool _isScrolled = false;
  late AnimationController _drawerController;
  late Animation<Offset> _drawerAnimation;
  bool _isDrawerOpen = false;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);

    _drawerController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
    );

    _drawerAnimation =
        Tween<Offset>(begin: const Offset(-1.0, 0.0), end: Offset.zero).animate(
          CurvedAnimation(parent: _drawerController, curve: Curves.easeInOut),
        );
  }

  void _onScroll() {
    if (_scrollController.offset > 30 && !_isScrolled) {
      setState(() => _isScrolled = true);
    } else if (_scrollController.offset <= 30 && _isScrolled) {
      setState(() => _isScrolled = false);
    }
  }

  void _openDrawer() {
    setState(() => _isDrawerOpen = true);
    _drawerController.forward();
  }

  void _closeDrawer() {
    _drawerController.reverse().then((_) {
      setState(() => _isDrawerOpen = false);
    });
  }

  @override
  void dispose() {
    _scrollController.dispose();
    _drawerController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.whiteColor,
      body: Stack(
        children: [
          SafeArea(
            child: CustomScrollView(
              controller: _scrollController,
              slivers: [
                SliverPersistentHeader(
                  pinned: true,
                  delegate: CustomAppBarDelegate(
                    isScrolled: _isScrolled,
                    isSearchIconShow: true,
                    onPressedDrawer: _openDrawer,
                    onPressedProfile: () {},
                    onPressedFave: () {},
                    onPressedBasket: () {},
                  ),
                ),
                SliverToBoxAdapter(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _buildHeroBanner(),
                      SizedBox(height: 18.h),
                      _buildFeatureCards(),
                      SizedBox(height: 18.62.h),
                      _buildFeatureCardSwiper(),
                      SizedBox(height: 18.99.h),
                    ],
                  ),
                ),
                SliverPadding(
                  padding: EdgeInsets.symmetric(horizontal: 16.w),
                  sliver: SliverGrid(
                    gridDelegate:
                        const SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: 2,
                          childAspectRatio: 0.65,
                          crossAxisSpacing: 16,
                          mainAxisSpacing: 16,
                        ),
                    delegate: SliverChildBuilderDelegate(
                      (context, index) => _buildProductCard(index),
                      childCount: 20,
                    ),
                  ),
                ),
                const SliverToBoxAdapter(child: SizedBox(height: 24)),
              ],
            ),
          ),
          if (_isDrawerOpen)
            GestureDetector(
              onTap: _closeDrawer,
              onHorizontalDragUpdate: (details) {
                if (details.primaryDelta! < -5) {
                  _closeDrawer();
                }
              },
              child: Container(
                color: Colors.black.withOpacity(0.5),
                child: GestureDetector(
                  onTap: () {},
                  child: SlideTransition(
                    position: _drawerAnimation,
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: CustomDrawer(onClose: _closeDrawer),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildHeroBanner() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          height: 173.h,
          width: double.infinity,
          child: Image.asset(AppAssets.bannerImg),
        ),
        Padding(
          padding: EdgeInsets.only(
            left: 16.w,
            right: 16.w,
            top: 18.h,
            bottom: 8.h,
          ),
          child: Text(
            "ABOUT COMPANY NAME",
            style: TextStyle(
              fontSize: 16.sp,
              fontWeight: FontWeight.w500,
              color: AppColors.blackColor,
              height: 1.56.h,
            ),
          ),
        ),
        Padding(
          padding: EdgeInsets.only(left: 16.w, right: 16.w, bottom: 8.h),
          child: Text(
            "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged.",
            style: TextStyle(
              fontSize: 14.sp,
              fontWeight: FontWeight.w400,
              color: AppColors.fashionGreyColor,
              height: 1.56.h,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildFeatureCards() {
    final features = [
      {'icon': AppAssets.returnIcon, 'title': '15 DAYS EASY\nRETURN'},
      {'icon': AppAssets.cashImg, 'title': 'CASH ON\nDELIVERY'},
      {'icon': AppAssets.shippingImg, 'title': 'FREE SHIPPING\nABOVE ₹2,500'},
    ];

    return Padding(
      padding: EdgeInsets.symmetric(horizontal: 16.w),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: features.map((feature) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Image.asset(feature['icon'] as String, width: 52.w, height: 52.h),
              SizedBox(height: 14.h),
              Text(
                feature['title'] as String,
                style: TextStyle(
                  color: AppColors.blackColor,
                  fontSize: 14.sp,
                  fontWeight: FontWeight.w500,
                  height: 1.56.h,
                ),
                textAlign: TextAlign.center,
              ),
            ],
          );
        }).toList(),
      ),
    );
  }

  Widget _buildFeatureCardSwiper() {
    final features = [
      {'icon': AppAssets.slideImg},
      {'icon': AppAssets.slideImg},
      {'icon': AppAssets.slideImg},
    ];

    return SizedBox(
      height: 173.39.h,
      child: Swiper(
        itemCount: features.length,
        loop: false,
        autoplay: false,
        viewportFraction: 0.80,
        // scale: 0.85,
        itemBuilder: (context, index) {
          return Container(
            margin: EdgeInsets.symmetric(horizontal: 8.w, vertical: 2.h),
            decoration: BoxDecoration(
              color: AppColors.whiteColor,
              borderRadius: BorderRadius.circular(5.6.r),
              boxShadow: [
                BoxShadow(
                  color: AppColors.blackColor.withValues(alpha: 0.40),
                  blurRadius: 1.r,
                  offset: const Offset(0, 1),
                ),
              ],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(5.6.r),
              child: Image.asset(
                features[index]['icon'] as String,
                fit: BoxFit.cover,
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildProductCard(int index) {
    final products = [
      {
        'brandName': 'Brand Name',
        'name': 'Eco-Friendly Boutique Jute Kurta Suit Set - Blue',
        'strickPrice': '₹4678',
        'price': '₹3,499.00',
        'offer': '26%',
        'color': const Color(0xFFf5f5f4),
      },
      {
        'brandName': 'Brand Name',
        'name': 'Linen Handwoven Buttoned Shirt Suit Set - Blue',
        'strickPrice': '₹4678',
        'price': '₹2,999.00',
        'offer': '50%',
        'color': const Color(0xFFe7e5e4),
      },
      {
        'brandName': 'Brand Name',
        'name': 'Soft Knit Oversized Sweater Suit Set - Blue',
        'strickPrice': '₹4678',
        'price': '₹2,799.00',
        'offer': '30%',
        'color': const Color(0xFFd6d3d1),
      },
      {
        'brandName': 'Brand Name',
        'name': 'Premium Puffer Jacket Suit Set - Blue',
        'strickPrice': '₹4678',
        'price': '₹4,299.00',
        'offer': '15%',
        'color': const Color(0xFFfef3c7),
      },
    ];

    final product = products[index % products.length];

    return Container(
      decoration: BoxDecoration(color: AppColors.whiteColor),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Container(
              decoration: BoxDecoration(
                color: product['color'] as Color,
                // borderRadius: const BorderRadius.vertical(
                //   top: Radius.circular(12),
                // ),
              ),
              child: Stack(
                children: [
                  Center(
                    child: Icon(
                      Icons.checkroom,
                      size: 64,
                      color: Colors.black.withValues(alpha: 0.1),
                    ),
                  ),
                  // Positioned(
                  //   top: 8,
                  //   right: 8,
                  //   child: Container(
                  //     padding: const EdgeInsets.all(6),
                  //     decoration: const BoxDecoration(
                  //       color: AppColors.whiteColor,
                  //       shape: BoxShape.circle,
                  //     ),
                  //     child: const Icon(
                  //       Icons.favorite_border,
                  //       size: 18,
                  //       color: Colors.black87,
                  //     ),
                  //   ),
                  // ),
                ],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(1),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  product['brandName'] as String,
                  style: TextStyle(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w400,
                    height: 1.56.h,
                    color: AppColors.fashionGreyColor,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                SizedBox(height: 2.h),
                Text(
                  product['name'] as String,
                  style: TextStyle(
                    fontSize: 12.sp,
                    fontWeight: FontWeight.w400,
                    height: 1.56.h,
                    color: AppColors.blackColor,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Text(
                      product['strickPrice'].toString(),
                      style: TextStyle(
                        fontSize: 11.sp,
                        fontWeight: FontWeight.w600,
                        color: AppColors.fashionGreyColor,
                        decoration: TextDecoration.lineThrough,
                        height: 1.56.h,
                      ),
                    ),
                    SizedBox(width: 2.w,),
                    Text(
                      product['price'].toString(),
                      style: TextStyle(
                        fontSize: 11.sp,
                        fontWeight: FontWeight.w500,
                        color: AppColors.blackColor,
                        height: 1.56.h,
                      ),
                    ),
                    SizedBox(width: 2.w,),
                    Text(
                      "${product['offer'].toString()} OFF",
                      style: TextStyle(
                        fontSize: 11.sp,
                        fontWeight: FontWeight.w400,
                        color: AppColors.offerColor,
                        height: 1.56.h,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
