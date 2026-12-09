import segno, os
out = os.path.expanduser("~/Movies/FollowTheStar-demo/qr"); os.makedirs(out, exist_ok=True)
for n, u in (("journey", "https://followthestar.church/journey/"), ("play", "https://followthestar.church/play/")):
    q = segno.make(u, error="h")
    q.save(f"{out}/{n}.png", scale=24, border=2, dark="#0b0d2c", light="#ffffff")
    q.save(f"{out}/{n}.svg", scale=10, border=2, dark="#0b0d2c", light="#ffffff")
print(os.listdir(out))
