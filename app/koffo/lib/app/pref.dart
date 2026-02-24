import 'package:shared_preferences/shared_preferences.dart';

class SecureStorageHelper {
  static SharedPreferences? _prefs;

  // Initialize SharedPreferences (call this before using other methods)
  static Future<void> init() async {
    _prefs = await SharedPreferences.getInstance();
  }

  // Ensure preferences are initialized
  static Future<void> _ensureInitialized() async {
    if (_prefs == null) {
      await init();
    }
  }

  // Boolean operations
  static Future<void> setBool(String key, bool value) async {
    await _ensureInitialized();
    await _prefs!.setBool(key, value);
  }

  static Future<bool?> getBool(String key) async {
    await _ensureInitialized();
    return _prefs!.getBool(key);
  }

  static Future<bool> getBoolOrDefault(String key, bool defaultValue) async {
    await _ensureInitialized();
    return _prefs!.getBool(key) ?? defaultValue;
  }

  // String operations
  static Future<void> setString(String key, String value) async {
    await _ensureInitialized();
    await _prefs!.setString(key, value);
  }

  static Future<String?> getString(String key) async {
    await _ensureInitialized();
    return _prefs!.getString(key);
  }

  static Future<String> getStringOrDefault(
    String key,
    String defaultValue,
  ) async {
    await _ensureInitialized();
    return _prefs!.getString(key) ?? defaultValue;
  }

  // Integer operations
  static Future<void> setInt(String key, int value) async {
    await _ensureInitialized();
    await _prefs!.setInt(key, value);
  }

  static Future<int?> getInt(String key) async {
    await _ensureInitialized();
    return _prefs!.getInt(key);
  }

  static Future<int> getIntOrDefault(String key, int defaultValue) async {
    await _ensureInitialized();
    return _prefs!.getInt(key) ?? defaultValue;
  }

  // Double operations
  static Future<void> setDouble(String key, double value) async {
    await _ensureInitialized();
    await _prefs!.setDouble(key, value);
  }

  static Future<double?> getDouble(String key) async {
    await _ensureInitialized();
    return _prefs!.getDouble(key);
  }

  static Future<double> getDoubleOrDefault(
    String key,
    double defaultValue,
  ) async {
    await _ensureInitialized();
    return _prefs!.getDouble(key) ?? defaultValue;
  }

  // List operations - Note: SharedPreferences doesn't have direct list support
  static Future<void> setStringList(String key, List<String> value) async {
    await _ensureInitialized();
    await _prefs!.setStringList(key, value);
  }

  static Future<List<String>?> getStringList(String key) async {
    await _ensureInitialized();
    return _prefs!.getStringList(key);
  }

  static Future<List<String>> getStringListOrDefault(
    String key,
    List<String> defaultValue,
  ) async {
    await _ensureInitialized();
    return _prefs!.getStringList(key) ?? defaultValue;
  }

  // Utility operations
  static Future<void> clear() async {
    await _ensureInitialized();
    await _prefs!.clear();
  }

  static Future<void> remove(String key) async {
    await _ensureInitialized();
    await _prefs!.remove(key);
  }

  static Future<bool> containsKey(String key) async {
    await _ensureInitialized();
    return _prefs!.containsKey(key);
  }

  // Get all keys
  static Future<Set<String>> getKeys() async {
    await _ensureInitialized();
    return _prefs!.getKeys();
  }

  // Reload preferences (useful if another process might have modified them)
  static Future<void> reload() async {
    await _ensureInitialized();
    await _prefs!.reload();
  }

  // Check if initialized
  static bool isInitialized() {
    return _prefs != null;
  }
}
