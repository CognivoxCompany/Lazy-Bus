import 'package:flutter/material.dart';

import '../../core/network/api_client.dart';
import '../../core/network/catalog_api.dart';
import '../../core/theme/app_colors.dart';
import '../../l10n/l10n.dart';

/// Bottom sheet with the cities LazyBus runs from (or to). Returns the city
/// picked, or null. For "To", cities served from [from] are listed first.
Future<String?> pickCity(
  BuildContext context, {
  required bool isFrom,
  String? from,
}) {
  return showModalBottomSheet<String>(
    context: context,
    isScrollControlled: true, // room for the keyboard while searching
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
    ),
    builder: (ctx) => _CitySheet(isFrom: isFrom, from: from),
  );
}

class _CitySheet extends StatefulWidget {
  final bool isFrom;
  final String? from;
  const _CitySheet({required this.isFrom, this.from});

  @override
  State<_CitySheet> createState() => _CitySheetState();
}

class _CitySheetState extends State<_CitySheet> {
  late Future<CityList> _future = CatalogApi.instance.cities();
  final _search = TextEditingController();

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<CityList>(
      future: _future,
      builder: (context, snap) {
        if (snap.connectionState != ConnectionState.done) {
          return const SizedBox(
            height: 180,
            child: Center(child: CircularProgressIndicator()),
          );
        }
        if (snap.hasError) {
          return SizedBox(
            height: 200,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  Icons.wifi_off_rounded,
                  color: AppColors.textGrey,
                  size: 36,
                ),
                const SizedBox(height: 8),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 24),
                  child: Text(
                    snap.error is ApiException
                        ? '${snap.error}'
                        : context.l10n.couldNotLoadCities,
                    textAlign: TextAlign.center,
                  ),
                ),
                TextButton(
                  onPressed: () => setState(
                    () => _future = CatalogApi.instance.cities(refresh: true),
                  ),
                  child: Text(context.l10n.tryAgain),
                ),
              ],
            ),
          );
        }
        final list = snap.data!;
        final cities = widget.isFrom
            ? list.from
            : (widget.from == null ? list.to : list.toFrom(widget.from!));
        if (cities.isEmpty) {
          return SizedBox(
            height: 160,
            child: Center(child: Text(context.l10n.noRoutesRunning)),
          );
        }
        final q = _search.text.trim().toLowerCase();
        final shown = q.isEmpty
            ? cities
            : cities.where((c) => c.toLowerCase().contains(q)).toList();
        final media = MediaQuery.of(context);
        return Padding(
          padding: EdgeInsets.only(bottom: media.viewInsets.bottom),
          child: ConstrainedBox(
            constraints: BoxConstraints(maxHeight: media.size.height * 0.75),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 18, 20, 4),
                  child: Text(
                    widget.isFrom ? context.l10n.from : context.l10n.to,
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
                  child: TextField(
                    controller: _search,
                    autofocus: true,
                    textCapitalization: TextCapitalization.words,
                    onChanged: (_) => setState(() {}),
                    onSubmitted: (_) {
                      if (shown.length == 1) {
                        Navigator.pop(context, shown.first);
                      }
                    },
                    decoration: InputDecoration(
                      hintText: context.l10n.searchCity,
                      prefixIcon: const Icon(Icons.search),
                      suffixIcon: _search.text.isEmpty
                          ? null
                          : IconButton(
                              icon: const Icon(Icons.close),
                              onPressed: () => setState(_search.clear),
                            ),
                    ),
                  ),
                ),
                Flexible(
                  child: shown.isEmpty
                      ? Padding(
                          padding: const EdgeInsets.all(32),
                          child: Text(
                            context.l10n.noCityFound,
                            textAlign: TextAlign.center,
                            style: TextStyle(color: AppColors.textGrey),
                          ),
                        )
                      : ListView.separated(
                          shrinkWrap: true,
                          padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
                          itemCount: shown.length,
                          separatorBuilder: (_, _) => const Divider(height: 1),
                          itemBuilder: (_, i) {
                            final c = shown[i];
                            return ListTile(
                              leading: const Icon(
                                Icons.location_on_outlined,
                                color: AppColors.primary,
                              ),
                              title: Text(
                                c,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              onTap: () => Navigator.pop(context, c),
                            );
                          },
                        ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
