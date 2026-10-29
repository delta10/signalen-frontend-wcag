# Configuration

The application reads `config.json` from the project root. Keep the file valid JSON: strings use double quotes, booleans use `true` or `false`, and numeric values are written without quotes.

## API And Frontend URLs

- `baseUrlApi`: Base URL for the Signalen API. Include the trailing slash because the application appends API paths to this value.
- `pdokUrlApi`: Base URL for the PDOK location server.
- `frontendUrl`: Public URL of this frontend.

### Utrecht preview configuration

The checked-in configuration enables the Utrecht theme, logo, municipal address
search and contact details. The map is centred on Utrecht using the PDOK location
server's town centroid. Provincial road layers, hectometer search and the Brabant
selection restriction are removed.

The available history of `config.json` contains Utrecht branding in commits
`d9f9c34` and `5b81f84`; these configurations used Meierijstad demo assets.
Commit `a47a67b` also used the Utrecht theme with the Meierijstad demo API.
No Utrecht acceptance URL was found in the 76 available revisions examined.

- `baseUrlApi` uses the historical Meierijstad demo API, which currently responds
  successfully on its public categories endpoint.
- `base.assets_url` uses the matching Meierijstad demo frontend for API assets.
- `frontendUrl` is `http://localhost:3000` for local preview. The historical
  `signalen.demo.meierijstad.delta10.cloud` hostname no longer resolves.

This is a local Utrecht preview backed by Meierijstad demo data. Configure the
actual frontend URL and matching API/assets URLs when a Utrecht environment is
available. A missing URL in Git history does not establish that no such
environment exists elsewhere.

## Map Background

- `mapStyle`: Optional full MapLibre style URL for light mode. When set, this takes precedence over `maptilerMap`.
- `mapStyleDarkMode`: Optional full MapLibre style URL for dark mode. Falls back to `mapStyle` when omitted.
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

The MapTiler settings below are optional when a provider-independent style is
configured for the active theme. Otherwise, the API key and MapTiler style URL
for the active theme are required.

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
- `base.assets_url`: Base URL used for API-provided assets such as feature icons. Do not include a trailing slash.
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
- `url`: Logo file path relative to `public/assets/`.
- `dark_mode_url`: Optional dark-mode logo file path relative to `public/assets/`.
- `width`: Optional logo width in pixels.
- `height`: Optional logo height in pixels.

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
