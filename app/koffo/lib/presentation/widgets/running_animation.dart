import 'package:flutter/material.dart';

class RunningRow extends StatefulWidget {
  final Widget child;
  final Duration duration;

  const RunningRow({
    super.key,
    required this.child,
    this.duration = const Duration(seconds: 14),
  });

  @override
  State<RunningRow> createState() => _RunningRowState();
}

class _RunningRowState extends State<RunningRow>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  late final Animation<Offset> _animation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: widget.duration)
      ..repeat();

    // LEFT ➜ RIGHT animation
    _animation = Tween<Offset>(
      begin: const Offset(1.2, 0),
      end: const Offset(-1.8, 0),
    ).animate(CurvedAnimation(parent: _controller, curve: Curves.linear));
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ClipRect(
      child: SlideTransition(position: _animation, child: widget.child),
    );
  }
}
