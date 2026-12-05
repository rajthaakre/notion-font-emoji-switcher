"""Prepare local emoji fonts for the unpacked Notion Type extension."""

import argparse
import os
import struct
from pathlib import Path


def checksum(data):
    padded = data + b"\0" * (-len(data) % 4)
    return sum(value[0] for value in struct.iter_unpack(">I", padded)) & 0xFFFFFFFF


def read_tables(data):
    count = struct.unpack_from(">H", data, 4)[0]
    return {
        tag: data[offset:offset + length]
        for tag, _, offset, length in struct.iter_unpack(">4sIII", data[12:12 + count * 16])
    }


def single_strike(bitmaps, locations, target_ppem=96):
    version, count = struct.unpack_from(">II", locations)
    records = [locations[8 + 48 * i:56 + 48 * i] for i in range(count)]
    record = min(records, key=lambda item: abs(item[44] - target_ppem))
    start, length, subtable_count = struct.unpack_from(">III", record)
    indexes = bytearray(locations[start:start + length])
    compact = bytearray(bitmaps[:4])
    for index in range(subtable_count):
        first, last, offset = struct.unpack_from(">HHI", indexes, index * 8)
        index_format, image_format, image_start = struct.unpack_from(">HHI", indexes, offset)
        if (index_format, image_format) != (1, 17):
            raise ValueError("Expected the Windows release's format 1/17 color bitmap strike.")
        first_byte = struct.unpack_from(">I", indexes, offset + 8)[0]
        end_byte = struct.unpack_from(">I", indexes, offset + 8 + 4 * (last - first + 1))[0]
        if first_byte != 0 or image_start + end_byte > len(bitmaps):
            raise ValueError("Invalid bitmap offsets.")
        struct.pack_into(">I", indexes, offset + 4, len(compact))
        compact.extend(bitmaps[image_start:image_start + end_byte])

    return bytes(compact), struct.pack(">III", version, 1, 56) + record[4:] + indexes


def build_sfnt(tables):
    count = len(tables)
    exponent = count.bit_length() - 1
    search_range = 16 << exponent
    header = struct.pack(">IHHHH", 0x10000, count, search_range, exponent, 16 * count - search_range)
    data = bytearray()
    directory = bytearray()
    for tag, table in sorted(tables.items()):
        if tag == b"head":
            table = table[:8] + bytes(4) + table[12:]
            head_start = 12 + 16 * count + len(data)
        directory.extend(struct.pack(">4sIII", tag, checksum(table), 12 + 16 * count + len(data), len(table)))
        data.extend(table)
        data.extend(bytes(-len(data) % 4))

    result = bytearray(header + directory + data)
    struct.pack_into(">I", result, head_start + 8, (0xB1B0AFBA - checksum(result)) & 0xFFFFFFFF)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apple", type=Path, default=Path(os.environ.get("LOCALAPPDATA", ".")) /
                        "Microsoft/Windows/Fonts/AppleColorEmoji-Windows.ttf")
    parser.add_argument("--windows", type=Path, default=Path(os.environ.get("WINDIR", "C:/Windows")) /
                        "Fonts/seguiemj.ttf")
    options = parser.parse_args()
    if not options.apple.is_file():
        parser.error("Use --apple with AppleColorEmoji-Windows.ttf from https://github.com/samuelngs/apple-emoji-ttf/releases")
    apple = read_tables(options.apple.read_bytes())
    if not {b"CBDT", b"CBLC", b"head", b"cmap"}.issubset(apple):
        parser.error("The selected file is not the Windows build of Apple Color Emoji.")

    apple[b"CBDT"], apple[b"CBLC"] = single_strike(apple[b"CBDT"], apple[b"CBLC"])
    extension = Path(__file__).resolve().parent
    if not (extension / "manifest.json").is_file():
        extension /= "notion-type"
    if not (extension / "manifest.json").is_file():
        parser.error("Extract the extension ZIP before running this script.")
    directory = extension / "fonts"
    directory.mkdir(exist_ok=True)
    (directory / "apple.ttf").write_bytes(build_sfnt(apple))
    print("Prepared Apple Emoji.")
    if options.windows.is_file():
        windows = options.windows.read_bytes()
        if b"COLR" in read_tables(windows):
            (directory / "windows.ttf").write_bytes(windows)
            print("Prepared the original Windows Emoji fallback.")
        else:
            print("Using the system emoji fallback. Supply the original Windows font with --windows to override it.")


if __name__ == "__main__":
    main()
