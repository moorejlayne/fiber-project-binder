---
name: 'update-yarn-colors'
description: 'Research weaving yarn colors by brand and line, and make the candidate JSON file for the Fiber Project Binder yarn import. Use when asked to add, update or check yarn colors.'
---

# Update yarn colors

Makes a JSON file of yarn colors that someone reviews and accepts in the Fiber Project Binder app. The app compares it with the catalog, so names, line spellings and sources must stay the same from run to run.

Do the lines the user names. If none is named, ask which, and offer all of them. Work on one line at a time and make one file per line.

## Yarn lines and sources

Use these brand and line spellings exactly. Several sizes of one yarn are separate lines, because the app tells colors apart by brand, line and number.

| Brand                  | Line                                              | Size                            | Fiber         | Source                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------- | ------------------------------------------------- | ------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Maurice Brassard       | Cotton 8/2                                        | 8/2                             | Cotton        | https://lunaticfringeyarns.com/maurice-brassard-cotton-yarn-colors/ (hex codes published)                                                                                                                                                                                                                                                                  |
| Maurice Brassard       | Bamboo 8/2                                        | 8/2                             | Tencel/Bamboo | https://woolery.com/products/maurice-brassard-bamboo-8-2-yarn                                                                                                                                                                                                                                                                                              |
| Maurice Brassard       | Tencel 8/2                                        | 8/2                             | Tencel/Bamboo | https://weavingloomsdirect.com/products/maurice-brassard-tencel-8-2-weaving-yarn                                                                                                                                                                                                                                                                           |
| Maurice Brassard       | Cottolin 8/2                                      | 8/2                             | Mixed         | https://woolery.com/maurice-brassard-cottolin-8-2-yarn.html                                                                                                                                                                                                                                                                                                |
| UKI Supreme            | Mercerized Cotton 3/2, 5/2 and 10/2 (three lines) | as named                        | Cotton        | Names and three-digit numbers: https://camillavalleyfarm.com/knit/ukimercerizedcotton.htm. Photos for about 60 colors: https://halcyonyarn.com/products/5-2-pearl-cotton-yarn-mini-cone, used for all three sizes. For the rest: https://camillavalleyfarm.com/pics/yarn/uki/ukicolours/NUMBER.jpg, whose colors are less reliable, so say that in `notes` |
| Valley Yarns           | Cotton 8/2                                        | 8/2                             | Cotton        | https://yarn.com/products/valley-yarns-8-2-cotton                                                                                                                                                                                                                                                                                                          |
| Valley Yarns           | Valley Cotton 3/2, 5/2 and 10/2 (three lines)     | as named                        | Cotton        | Product pages linked from https://www.yarn.com/collections/valley-yarns-weaving-yarn                                                                                                                                                                                                                                                                       |
| Valley Yarns           | Tencel 8/2                                        | 8/2                             | Tencel/Bamboo | https://yarn.com/products/valley-yarns-8-2-tencel                                                                                                                                                                                                                                                                                                          |
| Lunatic Fringe         | Tubular Spectrum 10/2 and 20/2 (two lines)        | as named                        | Cotton        | https://lunaticfringeyarns.com/sitemap/tubular-spectrum-color-numbers/ (hex codes published)                                                                                                                                                                                                                                                               |
| Harrisville Designs    | Shetland                                          | blank unless the page gives one | Wool          | https://woolery.com/products/harrisville-shetland-wool-yarn. Its Evergreen (9) photo is really Peacock, for Highland too: use the photo on https://halcyonyarn.com/collections/all/products/harrisville-shetland-yarn-unwashed-cone                                                                                                                        |
| Harrisville Designs    | Highland                                          | blank unless the page gives one | Wool          | https://woolery.com/products/harrisville-highland-wool-yarn                                                                                                                                                                                                                                                                                                |
| Jane Stafford Textiles | Venne Organic Cotton 8/2                          | 8/2                             | Cotton        | https://janestaffordtextiles.com/products/8-2-organic-cotton-1                                                                                                                                                                                                                                                                                             |
| Euroflax               | Linen 14/2                                        | 14/2                            | Linen         | https://woolery.com/products/euroflax-linen-yarn-lace-weight                                                                                                                                                                                                                                                                                               |

A different line needs its own source: prefer published hex codes, then a shop with one close-up photo per color. Tell the user the source, and suggest adding it to this table.

## Steps

1. **Read the source page** with the web page reading tool. Ask for one line per color, `name|number|image filename`, and nothing else, plus the total count. Long pages get shortened, so ask in parts (first 40, next 40) and check that the parts add up to the total. For published codes, ask for `name|number|hex`. Never fill a gap from memory.
2. **Write `entries.json`**, a list with one object per color. The fields are listed below, plus `photo` when there is no published hex code.
3. **Run the script** at the end of this file, with a new, empty output folder for each line. It downloads the photos, measures each color, and writes `candidates.json` and `check.png`.
4. **Look at `check.png`.** Each photo sits beside its measured color, with the name below. Look for a block that doesn't match its photo, a name that doesn't fit its color (a mixed-up photo), and a photo that isn't a plain close-up. Fix those entries, or leave the color out and say so.
5. **Give the user both files**, named with the line and date. Say how many colors there are, which are missing and why, and which look doubtful. In the app's repository, save everything under `yarn-colors/`, which Git ignores, because the repository is public. In a Claude project, save them in the project's files.

## Fields

- `brand`, `line`, `size`, `fiber`: from the table. Fiber is one of Cotton, Tencel/Bamboo, Wool, Silk, Linen, Mixed, Other.
- `color_name`: as the source spells it, in title case. Keep French names in French.
- `color_number`: as the source shows it, including letters such as `BB5977`. Leave it blank if the page shows none. Don't take one from an image filename.
- `hex`: `#RRGGBB`. Leave it blank for the script to measure.
- `source_url`: the page the color came from.
- `is_complete_pull`: `true` only if the file has every color the source lists for that line, and the source carries the whole line. The app offers to remove catalog colors missing from a complete file, so use `false` when unsure. The script changes it to `false` if any color fails.
- `notes`: for a photo, `Approximate: measured from a shop photo, YYYY-MM-DD.` For Lunatic Fringe's codes, `Approximate: matched by eye to a Pantone chip by Lunatic Fringe Yarns.` Add anything odd about that color.
- `photo`: the full image address. On these shops it is `https://SHOP/cdn/shop/files/FILENAME?width=360`. The script removes this field.

## Limits

- **Accuracy.** In a test on 40 Brassard cottons, colors measured from photos differed from Lunatic Fringe's codes by about 14 on the CIE76 scale, which is easy to see side by side. Neither is exact: lighting, screens and dye lots vary. Never describe a color as exact.
- **Doubtful photos.** Shops sometimes show the wrong photo. In Brassard tencel, the photos of Teal, Slate, Fir Green, Cactus and Periwinkle don't fit their names or numbers, so say so in `notes`. Halcyon's tencel photos are no better: several are its bamboo photos.
- **Same number, different fiber.** Brassard uses the same numbers across fibers, but cotton's hex codes are not right for bamboo or tencel. Measure those separately.
- **Shop limits.** These shops answer 429 to scripts that ask for their product pages. Read pages with the web page tool, and use the script only for images. If images are refused too, stop and try later. Don't disguise the script as a browser.
- **Blocked sites.** If the network refuses a site, ask the user to allow that exact host. If photos can't be downloaded at all, say so. Never guess a hex code from a color's name.

## Script

Save as `measure_swatches.py`, outside the folder the photos go in. It needs Python with Pillow. Run `python3 -I measure_swatches.py entries.json output-folder`.

```python
"""Usage: python3 -I measure_swatches.py entries.json output-folder
Entries use the candidate fields. One with no "hex" needs a "photo" web address."""
import io, json, pathlib, re, subprocess, sys, time
from PIL import Image, ImageCms, ImageDraw

entries_path, output_folder = sys.argv[1], pathlib.Path(sys.argv[2])
photo_folder = output_folder / "photos"
photo_folder.mkdir(parents=True, exist_ok=True)

def open_as_srgb(path):
    image = Image.open(path)
    profile = image.info.get("icc_profile")
    if profile and image.mode == "RGB":
        image = ImageCms.profileToProfile(image, ImageCms.ImageCmsProfile(io.BytesIO(profile)), ImageCms.createProfile("sRGB"))
    return image.convert("RGB")

def measure(image):
    # The middle of the photo, skipping shadows between strands and the brightest shine.
    small = image.resize((120, 120), Image.BOX)
    corners = [small.getpixel(point) for point in ((1, 1), (118, 1), (1, 118), (118, 118))]
    on_white = all(min(corner) > 245 for corner in corners)  # a skein or cone on a white background
    small = small.crop((45, 30, 75, 90) if on_white else (18, 18, 102, 102))
    raw = small.tobytes()
    pixels = [tuple(raw[start:start + 3]) for start in range(0, len(raw), 3)]
    if on_white:
        pixels = [pixel for pixel in pixels if min(pixel) < 225] or pixels
    pixels.sort(key=lambda pixel: 0.2126 * pixel[0] + 0.7152 * pixel[1] + 0.0722 * pixel[2])
    band = pixels[int(len(pixels) * 0.6):int(len(pixels) * 0.9)]
    return "#" + "".join(f"{round(sum(pixel[channel] for pixel in band) / len(band)):02X}" for channel in range(3))

entries = json.loads(pathlib.Path(entries_path).read_text())
finished, failed, tiles, seen = [], [], [], set()
for index, entry in enumerate(entries):
    key = tuple(entry[field].strip().lower() for field in ("brand", "line")) + ((entry["color_number"] or entry["color_name"]).strip().lower(),)
    if key in seen:
        failed.append(f"{entry['color_name']}: duplicate"); continue
    seen.add(key)
    photo_address, photo = entry.pop("photo", None), None
    if not entry.get("hex"):
        path = photo_folder / f"{index}.jpg"
        if not path.exists():
            result = subprocess.run(["curl", "-sSfL", "-m", "20", "-o", str(path), "--", photo_address], capture_output=True, text=True)
            time.sleep(0.5)
            if result.returncode:
                path.unlink(missing_ok=True)
                failed.append(f"{entry['color_name']}: {result.stderr.strip()}"); continue
        try:
            photo = open_as_srgb(path)
        except Exception as error:
            failed.append(f"{entry['color_name']}: {error}"); continue
        entry["hex"] = measure(photo)
    if not re.fullmatch("#[0-9A-Fa-f]{6}", entry["hex"]):
        failed.append(f"{entry['color_name']}: bad hex {entry['hex']}"); continue
    finished.append(entry)
    tiles.append((entry, photo))

if failed:  # a color is missing, so the app must not offer to remove it
    for entry in finished:
        entry["is_complete_pull"] = False
(output_folder / "candidates.json").write_text(json.dumps(finished, indent=2, ensure_ascii=False))

columns, width, height = 7, 170, 130
sheet = Image.new("RGB", (columns * width, -(-len(tiles) // columns) * height), "white")
draw = ImageDraw.Draw(sheet)
for index, (entry, photo) in enumerate(tiles):
    left, top = index % columns * width, index // columns * height
    if photo:
        sheet.paste(photo.resize((80, 95)), (left, top))
    draw.rectangle((left + (80 if photo else 0), top, left + 160, top + 95), fill=entry["hex"])
    draw.text((left + 2, top + 98), f"{entry['color_name'][:24]}\n{entry['color_number']} {entry['hex']}", fill="black")
sheet.save(output_folder / "check.png")
print(len(finished), "colors written;", len(failed), "failed")
print("\n".join(failed))
```
