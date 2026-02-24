import 'package:intl/intl.dart';

String formatDate(String isoDate) {
  try {
    final DateTime dateTime = DateTime.parse(isoDate);
    final DateFormat formatter = DateFormat('dd MMMM yyyy, hh:mm a');
    return formatter.format(dateTime);
  } catch (e) {
    print('Error formatting date: $e');
    return isoDate;
  }
}
