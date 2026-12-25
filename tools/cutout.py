"""Removes the white background of a painted picture: cutout.py <in.png> <out.png>"""
import sys
import cv2
import numpy as np

src, dst = sys.argv[1:3]
img = cv2.imread(src, cv2.IMREAD_COLOR)
h, w = img.shape[:2]
near_white = (img.min(axis=2) > 232).astype(np.uint8)
n, labels = cv2.connectedComponents(near_white, connectivity=4)
border = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
bg = np.isin(labels, border[border != 0])
# enclosed gaps (between an arm and the body, etc.) are pure paper white; painted whites are shaded
pure = (img.min(axis=2) > 246).astype(np.uint8)
n2, lab2, stats, _ = cv2.connectedComponentsWithStats(pure, connectivity=4)
for i in range(1, n2):
    if stats[i, cv2.CC_STAT_AREA] > 120:
        bg |= lab2 == i
alpha = np.where(bg, 0, 255).astype(np.uint8)
alpha = cv2.erode(alpha, np.ones((3, 3), np.uint8), iterations=1)
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
ys, xs = np.where(alpha > 0)
out = np.dstack([img, alpha])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
cv2.imwrite(dst, out)
print("SAVED", dst, out.shape)
