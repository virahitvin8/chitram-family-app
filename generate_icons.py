from PIL import Image
import os

sizes = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

base_dir = "android/app/src/main/res"
src_img = "app-icon.png"

try:
    with Image.open(src_img) as img:
        for folder, size in sizes.items():
            out_dir = os.path.join(base_dir, folder)
            os.makedirs(out_dir, exist_ok=True)
            
            resized = img.resize((size, size), Image.Resampling.LANCZOS)
            
            resized.save(os.path.join(out_dir, "ic_launcher.png"))
            resized.save(os.path.join(out_dir, "ic_launcher_round.png"))
            resized.save(os.path.join(out_dir, "ic_launcher_foreground.png"))
            print(f"Generated {size}x{size} for {folder}")
except Exception as e:
    print("Error:", e)
