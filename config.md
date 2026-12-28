# Configuration

The application reads `config.json` from the project root. Keep the file valid JSON: strings use double quotes, booleans use `true` or `false`, and numeric values are written without quotes.

## API And Frontend URLs

- `baseUrlApi`: Base URL for the Signalen API. Include the trailing slash because the application appends API paths to this value.
- `pdokUrlApi`: Base URL for the PDOK location server.
- `frontendUrl`: Public URL of this frontend.

## Map Background

The default maps use Delta10's Signalen tiles without an API key. Light mode uses the hosted vector style. Dark mode uses the local MapLibre style at `/assets/signalen-dark.json`, which reverses the brightness of Delta10's raster tiles. Aerial photos and custom layers retain their original colors.

- `mapStyle` sets the MapLibre style URL for light mode and takes precedence over `maptilerMap`.
- `mapStyleDarkMode` sets the dark style URL. If omitted, a configured `mapStyle` also applies in dark mode. Both settings accept a full URL or a path starting with `/`.
- `mapAttribution`: Optional additional attribution for the background map. Map source credits are shown automatically; only configure this when the source omits required credits, to avoid duplicates.
- `aerialPhotoMap`: Optional raster aerial photography layer. The **Kaart / Luchtfoto** switch is only shown when `enabled` is `true` and at least one tile URL is configured.

`aerialPhotoMap` supports:

- `enabled`: Enables or disables the map switcher without removing the remaining configuration.
- `tiles`: One or more raster tile URL templates using `{z}`, `{x}`, and `{y}` placeholders.
- `attribution`: Optional attribution shown while the aerial photography is active.
- `glyphs`: Optional MapLibre glyph URL template. Configure this when custom symbol layers render text above the aerial photography.
- `tileSize`: Optional raster tile size. Defaults to `256`.
- `minZoom`: Optional minimum zoom level of the raster source.
- `maxZoom`: Optional maximum zoom level of the raster source.

The `text-font` of a custom symbol layer must name a font stack provided by the
configured `glyphs` service. The PDOK BRT glyph service provides
`Liberation Sans Bold`; requesting `Open Sans Bold` returns `404`, causing the
symbol text to disappear. Do not omit `text-font`: MapLibre would then use its
default font stack, which is not guaranteed to be available from the configured
glyph service either.

### MapTiler fallback

Existing deployments can use a MapTiler API key and style URL when no direct style URL is configured for the active theme. Without either configuration, the app uses the Delta10 defaults.

- `maptilerApiKey`: API key used for MapTiler style requests.
- `maptilerMap`: MapTiler style URL for light mode, without `/style.json`.
- `maptilerMapDarkMode`: MapTiler style URL for dark mode, without `/style.json`.
- `restrictSelectionArea`: When `true`, users can only select locations inside the configured bounds and outside the configured out-of-bounds selection area.
- `maptilerOutOfBoundsSelectionArea`: Tileset URL used to draw the restricted selection area. Required when `restrictSelectionArea` is `true`.
- `maptilerOutOfBoundsLayerId`: Source layer ID for the out-of-bounds tileset. Required when `restrictSelectionArea` is `true`.

## Organisation

All organisation-specific settings are nested under `base`.

- `base.municipality`: Internal organisation name. Also used as the theme name when `base.theme` is not set.
- `base.theme`: Optional theme name. The neutral `default` is used when the organisation JSON or generated CSS is missing. A token build always generates the default CSS, so no organisation theme file is required.
- `base.municipality_display_name`: Human-readable organisation name used in labels and fallback text.
- `base.naam`: Organisation name used in page metadata and page titles, for example `gemeente Amsterdam` or `provincie Noord-Brabant`.
- `base.favicon_url` accepts a full URL such as `https://example.org/favicon.png` or a path starting with `/`. The default is `/favicon.ico`.
- `base.fonts.googleStylesheetUrl`: Optional Google Fonts stylesheet URL loaded in the document head.

## Languages

`base.supportedLanguages` controls the available locales and the language switcher. The language switcher is only shown when more than one language is configured.

Each language entry has:

- `label`: Accessible label for the language switch link.
- `lang`: Locale code used in routes, for example `nl` or `en`.
- `name`: Visible language name.

## Header Logo

Logo settings are configured at `base.header.logo`.

- `alt`: Accessible text for the logo image. Follow the guidance at https://nldesignsystem.nl/wcag/2.4.4/#fout-verkeerde-linktekst-voor-een-link-met-een-afbeelding for image links.
- `url` accepts a full URL such as `https://example.org/logo.svg` or a path starting with `/`, such as `/assets/utrecht-logo.svg`.
- `dark_mode_url` optionally supplies a logo for dark mode in the same format. Both header variants use `url` when no dark logo is configured.
- `width`: Optional logo width in pixels.
- `height`: Optional logo height in pixels.

Both logo URLs are used as configured. Include the `/assets/` prefix for files in `public/assets/`. The bundled fallback marker loads from `/assets/images/` and no longer requires `base.assets_url`.

## Address Search

- `base.pdok_address_suggest.scope`: PDOK filter scope. Use `gemeente` for municipality-based address suggestions or `provincie` for province-based address suggestions.
- `base.pdok_address_suggest.organization`: Exact PDOK filter value for the selected scope.
- `base.pdok_hectometer_suggest.enabled`: Enables PDOK hectometer suggestions when set to `true`.
- `base.pdok_hectometer_suggest.bounds`: Optional rectangular search area for PDOK hectometer and street/road suggestions, as `[[west, south], [east, north]]`. The Brabant configuration uses `[[4.17, 51.21], [6.08, 51.88]]`. When `restrictSelectionArea` is enabled, hectometer results inside this rectangle are also checked against the reporting boundary before being displayed.
- `base.pdok_hectometer_suggest.roadNumberExceptions`: Optional exact road numbers to include alongside the default `N*` filter used for province configurations, for example `["A270"]`.
- `base.pdok_hectometer_suggest.maxResults`: Maximum number of suggestions requested from PDOK using `rows`. Defaults to `400`, before filtering invalid post numbers and outside results. Typing a more specific query narrows the results. This is a limit, not a guarantee that every post on a road is listed.

With `restrictSelectionArea` enabled, hectometer suggestions outside the reporting boundary are filtered out before the list is shown. Without this restriction, all valid PDOK suggestions in the search rectangle remain available. The selected result is checked again when clicked. Boundary lookup failures show an error instead of displaying unchecked results. The configured provincial `hectometrering` GeoJSON map layer filters invalid `TEKST` values in the browser, independently of PDOK search.

Street/road names and hectometer posts are shown together in the existing search field when hectometer search is enabled. Street/road results appear first as soon as PDOK returns them; hectometer posts are appended below after their boundary checks finish. Selecting a permitted result chooses that location. A street/road result outside the reporting boundary only moves the map and clears the previous location. The user must choose a permitted location before continuing. Boundary checks use the configured restriction source, not just the search rectangle.

## Map Defaults

Map settings are configured at `base.map`.

The desktop and mobile location pickers automatically show public reports from
`/signals/v1/public/signals/geography/` for the selected main category and
subcategory within the visible map area. Both category slugs and the map bounds
are sent to the API once the public categories endpoint confirms the selected
subcategory is public. Reports refresh after panning, zooming or changing
category. Opening a report shows its category and date without changing the
selected location or selected assets. Category icons come from the
public categories endpoint; a fallback marker is used if an icon is unavailable.
These reports are separate from the custom layers below and do not require a
`base.map.layers` entry.

The incident map and location pickers share `usePublicSignals` for fetching,
`PublicSignalMarkers` for marker selection, and `PublicSignalDetails` for report
details. The incident map and location pickers use the same marker popup on
desktop and mobile. The incident map includes the nearest address when available.
On mobile, selecting a report closes the filters panel to reveal the map popup.
The location pickers show reports for the form's selected categories and keep
the form selection when you open a report.

- `find_address_in_distance`: Search radius in meters when finding an address near a selected location.
- `minimal_zoom`: Minimum zoom level required before users can select a location.
- `default_zoom`: Initial map zoom level.
- `center`: Initial map center as `[latitude, longitude]`.
- `maxBounds`: Bounding box as `[[west, south], [east, north]]`.
- `layers`: Optional custom MapLibre layer groups rendered on the map.

Each custom map layer group has:

- `id`: Unique layer group ID.
- `source`: Map source configuration.
- `icons`: Optional icons to load before rendering the group layers.
- `layers`: One or more MapLibre style layers.

Source configuration supports:

- `type`: Source type, either `geojson` or `vector`.
- `url`: Optional source URL.
- `data`: Optional GeoJSON data URL or inline GeoJSON object.
- `promoteId`: Optional feature ID property.
- `tolerance`: Optional GeoJSON simplification tolerance.

Icon entries support:

- `id`: Icon ID used by layer layout properties such as `icon-image`.
- `url`: Icon file URL.
- `width`: Optional icon width in pixels.
- `height`: Optional icon height in pixels.

Style layer entries support:

- `id`: Unique style layer ID.
- `type`: Layer type. Supported values are `symbol`, `circle`, `line`, `fill`, and `background`.
- `sourceLayer`: Optional vector source layer name.
- `minzoom`: Optional minimum zoom level.
- `maxzoom`: Optional maximum zoom level.
- `filter`: Optional MapLibre filter expression.
- `layout`: Optional MapLibre layout properties.
- `paint`: Optional MapLibre paint properties.

## Links

Links are configured at `base.links`.

- `home`: Homepage URL used by the header logo.
- `about`: Footer link to information about the service.
- `privacy`: Footer link to the privacy statement.
- `accessibility`: Footer link to the accessibility statement.
- `help`: Help URL.

The footer currently renders `about`, `privacy`, and `accessibility` when their value is present.

## Contact

- `base.contact.tel`: Organisation telephone number. This field is available in the configuration, but is not currently rendered by the frontend.

## Text Overrides

Organisation-specific translated text is configured at `base.i18n`.

Currently supported:

- `base.i18n.<locale>.describe_report.alert.help_text`: Markdown text displayed on the first step of the incident flow. Use Markdown links for telephone numbers and email addresses. Leave empty to hide the information block.
- `base.i18n.<locale>.describe_report.alert.footer_help_text`: Optional Markdown text displayed in a second information block below the **Next** button on the first step. Leave empty or omit it to hide the block.

Example:

```json
"help_text": "Problemen met het indienen van een melding? Bel [0299452452](tel:+0299452452) of mail naar [meldingen@example.nl](mailto:meldingen@example.nl)."
```
