import 'package:koffo/app/pref.dart';

String? token = "";
String? userId = "";
String? userName = "";
String? email = "";
String? mobile = "";
bool? login = false;
bool studentRegisterSuccess = false;

// Load Global Variables
Future<void> loadGlobalVariables() async {
  token = await SecureStorageHelper.getString("token");
  userId = await SecureStorageHelper.getString("userId");
  userName = await SecureStorageHelper.getString("userName");
  email = await SecureStorageHelper.getString("email");
  mobile = await SecureStorageHelper.getString("mobileNumber");
  login = await SecureStorageHelper.getBool("loggedIn");
}
