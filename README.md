# Vidro

Dark glass for Spotify, over **your own wallpaper**. A theme for
[Spicetify](https://spicetify.app). *Vidro* is Portuguese for glass.

![Vidro with a snowy gas station as the wallpaper](preview.png)

- Pick any image: it becomes the blurred background, darkened so text stays
  readable.
- Play buttons, active songs and icons take the most vivid colour of the image.
  Black and white images get a white accent.
- The colours at the top of playlists, albums and artists fade into the glass.
- Your image never leaves your computer: only a small blurred copy is kept, inside
  Spotify itself.

## Install

**Marketplace:** open Marketplace in Spotify, go to Themes, sort by *Newest* and
install *Vidro*. The search box only looks through the themes already loaded.

**By hand** (Linux and macOS):

```sh
git clone https://github.com/reenji/spicetify-vidro ~/.config/spicetify/Themes/spicetify-vidro
spicetify config current_theme spicetify-vidro color_scheme Dark inject_theme_js 1
spicetify apply
```

On Windows, clone into `%appdata%\spicetify\Themes\spicetify-vidro` and run the
same two `spicetify` commands.

## Choose your wallpaper

Click your profile picture, then **Vidro → Choose wallpaper**. To go back to the
default background, use **Remove wallpaper**.

PNG, JPG, WebP and GIF work, and so do WebM videos, as a still frame. Spotify may
not open MP4 videos; use a screenshot of the video instead.

On Hyprland, my [dotfiles](https://github.com/reenji/hyprland-dotfiles) have a
version that follows the desktop wallpaper by itself.

## Problems

Spotify updates can rename parts of the app and break small details of the theme.
If something looks wrong, open an issue with a screenshot and your Spotify version.
