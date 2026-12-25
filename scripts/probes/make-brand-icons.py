from PIL import Image

source = r"C:\Users\KABALI GAMER\Downloads\iconv3-1.png"
image = Image.open(source).convert("RGBA")

# Ignore near-invisible compression fringe at the canvas edge.
alpha = image.getchannel("A").point(lambda value: 255 if value > 24 else 0)
bbox = alpha.getbbox()
print("trim bbox:", bbox)

left, top, right, bottom = bbox
width, height = right - left, bottom - top
margin = int(max(width, height) * 0.04)
canvas = max(width, height) + margin * 2
logo = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
logo.paste(image.crop(bbox), ((canvas - width) // 2, (canvas - height) // 2))

logo.resize((512, 512), Image.LANCZOS).save(r"public\brand\syntheos-icon.png", optimize=True)
logo.resize((180, 180), Image.LANCZOS).save(r"public\brand\syntheos-icon-180.png", optimize=True)
logo.resize((64, 64), Image.LANCZOS).save(r"public\brand\syntheos-icon-64.png", optimize=True)
logo.resize((32, 32), Image.LANCZOS).save(r"public\brand\syntheos-icon-32.png", optimize=True)
print("regenerated")