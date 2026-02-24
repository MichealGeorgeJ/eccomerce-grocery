import 'dart:developer';
import 'package:dio/dio.dart';
import 'package:koffo/app/pref.dart';
import 'package:koffo/core/constants/api_constants.dart';
import 'package:koffo/core/constants/app_constants.dart';
import 'package:koffo/core/network/interceptor.dart';

class ApiClient {
  static final Dio _dio = Dio();

  static Dio get dio => _dio;

  ApiClient._();

  static Future<void> initialize() async {
    _dio.options.baseUrl = ApiConstants.baseUrl;
    token = await SecureStorageHelper.getString("token");
    userId = await SecureStorageHelper.getString("userId");
    userName = await SecureStorageHelper.getString("userName");
    email = await SecureStorageHelper.getString("email");
    mobile = await SecureStorageHelper.getString("mobileNumber");
    login = await SecureStorageHelper.getBool("loggedIn");
    log("Token: $token");
    //
    _dio.options.headers = {'Authorization': 'Bearer $token'};
    //
    _dio.interceptors.add(LoggerInterceptor());
  }

  //
  static Future<void> updateToken({
    String? newToken,
    String? newUserId,
    String? newUserName,
    String? newUserEmail,
    String? newUserMobile,
  }) async {
    token = newToken;
    userId = newUserId;
    userName = newUserName;
    email = newUserEmail;
    mobile = newUserMobile;
    log("Token: $token");
    await SecureStorageHelper.setString("token", newToken!);
    await SecureStorageHelper.setString("userId", newUserId!);
    await SecureStorageHelper.setString("userName", newUserName!);
    await SecureStorageHelper.setString("email", newUserEmail!);
    await SecureStorageHelper.setString("mobileNumber", newUserMobile!);
    _dio.options.headers['Authorization'] = 'Bearer $token';
  }
}
