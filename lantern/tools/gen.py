# Генератор lantern/index.html: вся сцена — один SVG (вид сверху), масштабируется под экран.
# Запуск из корня репозитория: python3 lantern/tools/gen.py lantern/index.html lantern/tools/template.html
import json, sys

OUT = sys.argv[1]
W, H = 360, 652
E = []          # элементы сцены
def a(s): E.append(s)

def rect(x, y, w, h, fill, stroke=None, sw=1, rx=0, extra=''):
    st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
    return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" rx="{rx:g}" fill="{fill}"{st}{extra}/>'
def circ(x, y, r, fill, stroke=None, sw=1, extra=''):
    st = f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ''
    return f'<circle cx="{x:g}" cy="{y:g}" r="{r:g}" fill="{fill}"{st}{extra}/>'
def text(x, y, t, size=6.5, fill='#4f6f95', anchor='middle', weight=700, ls=.8):
    return (f'<text x="{x:g}" y="{y:g}" font-size="{size}" font-weight="{weight}" fill="{fill}" '
            f'text-anchor="{anchor}" letter-spacing="{ls}" dominant-baseline="central">{t}</text>')
LOCK = lambda x, y, c: (f'<g transform="translate({x:g},{y:g})" fill="none" stroke="{c}" stroke-width="1.1" stroke-linecap="round">'
                        f'<rect x="-2.6" y="-.6" width="5.2" height="4" rx=".8"/><path d="M-1.5 -.6v-1.3a1.5 1.5 0 0 1 3 0v1.3"/></g>')

def pill(cx, cy, label, fill, stroke, color, lock=False, size=6.2):
    w = len(label) * size * .72 + 12 + (7 if lock else 0)
    s = rect(cx - w / 2, cy - 6, w, 12, fill, stroke, .9, 6)
    tx = cx + (3.5 if lock else 0)
    if lock:
        s += LOCK(cx - w / 2 + 8, cy - .8, color)
    return s + text(tx, cy + .3, label, size, color)

# ---------------- фон за пределами сцены ----------------
a(rect(-600, -600, 1560, 1900, '#ece6d8'))
a(rect(-600, -600, 1560, 604, '#dfe8cf'))           # трава над путями

# ---------------- ВОКЗАЛ: пути, перроны ----------------
def track(y0, pid):
    s = rect(-600, y0, 1560, 24, '#e9e3d5')
    s += rect(-600, y0, 1560, 24, f'url(#{pid})')
    for yy in (y0 + 6, y0 + 18):
        s += f'<line x1="-600" y1="{yy}" x2="960" y2="{yy}" stroke="#8f8a7d" stroke-width="1.6"/>'
        s += f'<line x1="-600" y1="{yy - .7}" x2="960" y2="{yy - .7}" stroke="#c9c3b5" stroke-width=".5"/>'
    return s
a(track(4, 'sl1'))
a(track(50, 'sl2'))

def platform(y0, num, both):
    s = rect(-600, y0, 1560, 22, '#f1ece0')
    s += f'<line x1="-600" y1="{y0 + 1.5}" x2="960" y2="{y0 + 1.5}" stroke="#f2c24b" stroke-width="1.8" stroke-dasharray="3 1.5"/>'
    if both:
        s += f'<line x1="-600" y1="{y0 + 20.5}" x2="960" y2="{y0 + 20.5}" stroke="#f2c24b" stroke-width="1.8" stroke-dasharray="3 1.5"/>'
    for x in range(-560, 960, 46):              # опоры навеса
        s += rect(x - 1.5, y0 + 9.5, 3, 3, '#c8bea8', rx=.6)
    s += circ(14, y0 + 11, 6, '#4f6f95') + text(14, y0 + 11.3, str(num), 7, '#fff', ls=0)
    s += text(24, y0 + 11.3, f'ПЕРРОН {num}', 5.2, '#8c846f', 'start')
    for bx in (92, 252):                         # лавочки на перроне
        s += rect(bx, y0 + 7, 20, 5, '#e2c99a', '#c9ad78', .7, 1.5) + rect(bx, y0 + 7, 20, 1.6, '#c9ad78', rx=.8)
    return s
a(platform(28, 1, True))
a(platform(74, 2, False))
# табло отправлений на перроне 2
a(rect(150, 78, 60, 11, '#2b3a4a', rx=2) + rect(153, 80.5, 30, 2, '#ffcf6a', rx=1) + rect(186, 80.5, 21, 2, '#7fe0a0', rx=1)
  + rect(153, 84.5, 24, 2, '#ffcf6a', rx=1) + rect(186, 84.5, 16, 2, '#7fe0a0', rx=1))

# поезда (над рельсами)
def train(cls, y0, roof):
    s = f'<g class="{cls}">'
    for i in range(3):
        x = i * 67
        rx = 7 if i in (0, 2) else 3
        s += rect(x, y0, 64, 16, '#fff', '#7f93b0', 1.2, rx)
        s += rect(x + 2, y0 + 1.6, 60, 3, roof, rx=1.5)
        for k in range(6):
            s += rect(x + 7 + k * 9, y0 + 8, 6, 3.2, '#9fc7e8', rx=.8)
        if i < 2:
            s += rect(x + 64, y0 + 6, 3, 4, '#7f93b0')
    return s + '</g>'
a(train('train ta', 8, '#e8735f'))
a(train('train tb', 54, '#5a8fd6'))

# надземный пешеходный переход между перронами (над путём 2, поезда проходят под ним)
def footbridge(bx):
    bw = 20
    s = rect(bx + 2, 47, bw, 34, '#00000014', rx=2)                       # тень на путях
    s += rect(bx, 45, bw, 34, '#fff', '#9aa9bd', 1.2, 2)                   # настил
    s += f'<line x1="{bx + 2.5}" y1="46" x2="{bx + 2.5}" y2="78" stroke="#b9c6d6" stroke-width="1"/>'
    s += f'<line x1="{bx + bw - 2.5}" y1="46" x2="{bx + bw - 2.5}" y2="78" stroke="#b9c6d6" stroke-width="1"/>'
    for y0, y1 in ((33, 45), (79, 91)):                                    # лестницы на перронах
        s += rect(bx, y0, bw, y1 - y0, '#e9eef5', '#9aa9bd', 1, 1.5)
        for k in range(1, 6):
            yy = y0 + k * (y1 - y0) / 6
            s += f'<line x1="{bx + 1.5}" y1="{yy:.1f}" x2="{bx + bw - 1.5}" y2="{yy:.1f}" stroke="#b9c6d6" stroke-width=".7"/>'
    s += (f'<text x="{bx + bw / 2}" y="62" font-size="4.6" font-weight="700" fill="#4f6f95" text-anchor="middle" '
          f'letter-spacing=".5" dominant-baseline="central" transform="rotate(-90 {bx + bw / 2} 62)">ПЕРЕХОД</text>')
    return s
a(footbridge(300))
a(footbridge(122))

# ---------------- здание вокзала ----------------
BX0, BX1, BY0, BY1 = 12, 348, 100, 176
a(rect(BX0, BY0, BX1 - BX0, BY1 - BY0, '#fff', '#b9ae98', 2, 7))
a(rect(BX0 + 1, BY0 + 1, BX1 - BX0 - 2, BY1 - BY0 - 2, 'url(#tiles)', rx=6))
# двери на перрон (сверху) и проход в магазин (снизу)
a(rect(164, BY0 - 2, 32, 4, '#fff') + rect(166, BY0 - 1.5, 13, 3, '#bfe0f5', '#7aa6c8', .7, 1) + rect(181, BY0 - 1.5, 13, 3, '#bfe0f5', '#7aa6c8', .7, 1))
a(pill(46, BY0, 'ВОКЗАЛ', '#fffdf8', '#b9c8dc', '#4f6f95'))
# касса: будка с кассирами, окна, ограждения очереди, автоматы
a(rect(20, 108, 88, 24, '#eef5fb', '#b9cde3', 1.2, 4))
a(text(64, 113.5, 'КАССА', 5.4, '#4f6f95'))
for cx in (42, 86):
    a(circ(cx, 121, 3.6, '#f59a4a', '#d9792c', .8) + rect(cx - 9, 129.5, 18, 2.6, '#9fc7e8', rx=1))
for lx in (42, 86):
    for py in (140, 150, 160):
        a(circ(lx - 8, py, 1.2, '#9aa3ad') + circ(lx + 8, py, 1.2, '#9aa3ad'))
    a(f'<path d="M{lx - 8} 140V160M{lx + 8} 140V160" stroke="#d98a8a" stroke-width=".8"/>')
a(circ(42, 146, 3.2, '#52b36a', '#3f9a56', .7) + circ(86, 154, 3.2, '#8f86f0', '#7168d4', .7))
for ty in (110, 128, 146):
    a(rect(116, ty, 12, 14, '#fff', '#a9b9cc', 1, 2) + rect(118.5, ty + 2.5, 7, 5, '#5a8fd6', rx=1))
a(text(122, 166, 'БИЛЕТЫ', 4.2, '#8aa0b8', ls=.3))
# зал: часы
a(circ(180, 116, 6.5, '#fff', '#b9ae98', 1.2) + '<path d="M180 116v-4M180 116l2.6 1.8" stroke="#4f6f95" stroke-width=".9" stroke-linecap="round"/>')
# зона ожидания: скамейки со спинками, пассажиры, растения
a(text(270, 112, 'ЗОНА ОЖИДАНИЯ', 5.4, '#4f6f95'))
for row, by in enumerate((122, 139, 156)):
    for bx in (206, 262):
        a(rect(bx, by, 50, 8, '#e2c99a', '#c9ad78', .8, 2) + rect(bx, by, 50, 2.2, '#c9ad78', rx=1))
        for k in range(4):
            a(f'<line x1="{bx + 10 + k * 10}" y1="{by + 2.5}" x2="{bx + 10 + k * 10}" y2="{by + 8}" stroke="#d5bb88" stroke-width=".6"/>')
seated = [(216, 126, '#f2a65a'), (246, 126, '#4fcfc4'), (282, 143, '#8f86f0'), (226, 160, '#f26b5b'), (300, 160, '#52b36a')]
for x, y, c in seated:
    a(circ(x, y, 3, c, '#00000022', .6))
for px, py in ((338, 112), (338, 166), (200, 166)):
    a(circ(px, py, 5, '#8fd08a', '#6db368', 1) + circ(px, py, 2, '#6db368'))

# переход вокзал -> магазин (выход из магазина)
a(rect(166, BY1 - 1, 28, 6, '#fff'))

# ---------------- МАГАЗИН ----------------
MX0, MX1, MY0, MY1 = 12, 348, 180, 588
a(rect(MX0, MY0, MX1 - MX0, MY1 - MY0, '#fff', '#b9ae98', 2, 7))
# коридор
CX0, CX1 = 166, 194
a(rect(CX0, MY0 + 2, CX1 - CX0, MY1 - MY0 - 4, 'url(#tiles)'))
a(f'<line x1="180" y1="{MY0 + 10}" x2="180" y2="{MY1 - 10}" stroke="#e8e1d1" stroke-width=".8" stroke-dasharray="4 4"/>')
# выход (сверху) и вход (снизу)
a(rect(164, MY0 - 2, 32, 4, '#fff') + rect(166, MY0 - 1.5, 13, 3, '#bfe0f5', '#7aa6c8', .7, 1) + rect(181, MY0 - 1.5, 13, 3, '#bfe0f5', '#7aa6c8', .7, 1))
a(pill(180, MY0 + 10, 'ВЫХОД', '#5cb87a', '#4aa368', '#fff', size=5.4))
a(pill(46, MY0, 'МАГАЗИН', '#fffdf8', '#cfc6b2', '#a56a0d'))

units_js = []

def door_and_lane(x0, y0, w, side, dy):
    dx = x0 + w if side == 'L' else x0
    return rect(dx - 2.5, dy - 9, 5, 18, '#bfe0f5', '#7aa6c8', .8, 1.5), dx

def checkout(x0, y_line, w, slots_y, counter_h, stroke, sep):
    s = f'<line x1="{x0 + 6}" y1="{y_line}" x2="{x0 + w - 6}" y2="{y_line}" stroke="{sep}" stroke-width="1" stroke-dasharray="3 2"/>'
    step = (w - 12) / 4
    first_cx = None
    for i in range(4):
        sx = x0 + 6 + i * step + 2
        sw_ = step - 4
        if i == 0:
            s += rect(sx, slots_y, sw_, counter_h, '#fff', stroke, 1.1, 2.5)
            s += rect(sx + 2, slots_y + 2, sw_ * .55, counter_h - 4, '#5d6670', rx=1.2)
            for k in range(4):
                s += f'<line x1="{sx + 3 + k * sw_ * .14:.2f}" y1="{slots_y + 2.4}" x2="{sx + 3 + k * sw_ * .14:.2f}" y2="{slots_y + counter_h - 2.4}" stroke="#7c8792" stroke-width=".5"/>'
            s += rect(sx + sw_ * .64, slots_y + 2, sw_ * .3, counter_h * .45, '#2b4a5a', rx=1)
            s += circ(sx + sw_ / 2, slots_y + counter_h + 4.5, 3.4, '#f59a4a', '#d9792c', .7)   # кассир
            first_cx = sx + sw_ / 2
        else:
            s += rect(sx, slots_y, sw_, counter_h, 'none', '#c9cfc8', .9, 2.5, ' stroke-dasharray="2.5 2"')
            s += text(sx + sw_ / 2, slots_y + counter_h / 2 + .3, '+', 7, '#c2c8c1', ls=0)
    return s, first_cx

def unit(kind, name, col, y0, h, open_):
    x0 = 18 if col == 'L' else 198
    w = 144
    side = col
    stroke = '#8fcfa0' if open_ else '#d3cab6'
    fill = '#f3faf6' if open_ else '#faf7f0'
    dash = '' if open_ else ' stroke-dasharray="4 3"'
    s = rect(x0, y0, w, h, fill, stroke, 1.4, 6, dash)
    inner = ''
    big = h > 200
    lane_y = y0 + h - (46 if big else 34)
    door, dx = door_and_lane(x0, y0, w, side, lane_y)
    if kind == 'grocery':
        # холодильники вдоль стены
        inner += rect(x0 + 8, y0 + 16, w - 16, 12, '#e3f3fc', '#9cc6e0', 1, 2)
        for k in range(1, 8):
            fx = x0 + 8 + k * (w - 16) / 8
            inner += f'<line x1="{fx:.1f}" y1="{y0 + 16}" x2="{fx:.1f}" y2="{y0 + 28}" stroke="#b9d9ec" stroke-width=".7"/>'
        cols = ['#f26b5b', '#f3c43e', '#5cc58a', '#8f86f0', '#4fcfc4', '#f59a4a']
        for k in range(16):
            inner += circ(x0 + 12 + k * 7.9, y0 + 22, 1.5, cols[k % 6])
        # полки (гондолы) в два ряда
        for colx in (x0 + 8, x0 + w - 32):
            for k in range(5):
                sy = y0 + 36 + k * 34
                inner += rect(colx, sy, 24, 28, '#fff', '#b6dcc2', 1, 3)
                inner += f'<line x1="{colx + 12}" y1="{sy + 2}" x2="{colx + 12}" y2="{sy + 26}" stroke="#d6eadc" stroke-width="1"/>'
                for r in range(3):
                    for c in range(2):
                        inner += rect(colx + 2.5 + c * 11.5, sy + 3 + r * 8, 8, 6, cols[(k * 3 + r * 2 + c + (colx > x0 + 50)) % 6], rx=1)
        # фруктовый остров
        inner += rect(x0 + 50, y0 + 40, 44, 20, '#fbe9c9', '#e0c48e', 1, 4)
        for k in range(10):
            inner += circ(x0 + 55 + (k % 5) * 8.5, y0 + 46 + (k // 5) * 8, 2.8, ['#f26b5b', '#f59a4a', '#f3c43e', '#5cc58a', '#f26b5b'][k % 5])
        # тележки у входа
        aisle = [x0 + 40, y0 + 66, x0 + w - 40, lane_y - 12]
        co, pay_x = checkout(x0, lane_y + 9, w, lane_y + 13, 14, '#7cc493', '#b6dcc2')
        inner += co
    else:
        # общая сетка малых отделов
        if kind == 'clothes':
            hang = ['#f26b5b', '#5a8fd6', '#f3c43e', '#8f86f0', '#4fcfc4']
            for k, ry in enumerate((y0 + 24, y0 + 38, y0 + 52)):
                inner += f'<line x1="{x0 + 12}" y1="{ry}" x2="{x0 + 92}" y2="{ry}" stroke="#9aa3ad" stroke-width="1.2"/>'
                for j in range(9):
                    inner += rect(x0 + 14 + j * 8.6, ry - 3.5, 3, 7, hang[(j + k) % 5], rx=1)
            for j in range(2):
                fy = y0 + 18 + j * 24
                inner += rect(x0 + 104, fy, 30, 20, '#fff', '#c9b6d9', 1, 2)
                inner += f'<path d="M{x0 + 106} {fy + 2}q3 3 0 6t0 6t0 6" fill="none" stroke="#b996d6" stroke-width="1.2"/>'
            inner += circ(x0 + 72, y0 + 70, 4, '#fff', '#c9b6d9', 1)
        elif kind == 'pet':
            for j in range(2):
                ax = x0 + 10 + j * 42
                inner += rect(ax, y0 + 18, 36, 18, '#cfe9fb', '#8cc0e2', 1, 2)
                inner += f'<ellipse cx="{ax + 11}" cy="{y0 + 25}" rx="3" ry="1.6" fill="#f59a4a"/><ellipse cx="{ax + 24}" cy="{y0 + 30}" rx="3" ry="1.6" fill="#f3c43e"/>'
            for j in range(2):
                cx_ = x0 + 98 + j * 20
                inner += rect(cx_, y0 + 18, 16, 18, '#fff', '#b9a88a', 1, 2)
                for b in range(1, 4):
                    inner += f'<line x1="{cx_ + b * 4}" y1="{y0 + 18}" x2="{cx_ + b * 4}" y2="{y0 + 36}" stroke="#cbbb9c" stroke-width=".7"/>'
            for j in range(4):
                inner += rect(x0 + 12 + j * 30, y0 + 46, 24, 12, '#fff', '#d6c6a4', 1, 2) + rect(x0 + 15 + j * 30, y0 + 49, 7, 6, '#e8b06a', rx=1) + rect(x0 + 24 + j * 30, y0 + 49, 7, 6, '#8fcfa0', rx=1)
            inner += circ(x0 + 72, y0 + 70, 5, '#f6e2c4', '#e0c48e', 1)
        elif kind == 'pharmacy':
            inner += circ(x0 + 72, y0 + 26, 8, '#5cb87a') + rect(x0 + 70, y0 + 20.5, 4, 11, '#fff', rx=.6) + rect(x0 + 66.5, y0 + 24, 11, 4, '#fff', rx=.6)
            for colx in (x0 + 8, x0 + w - 30):
                for k in range(3):
                    sy = y0 + 16 + k * 18
                    inner += rect(colx, sy, 22, 14, '#fff', '#b8d8e6', 1, 2)
                    for c in range(3):
                        inner += rect(colx + 2.5 + c * 6.5, sy + 3, 4.5, 8, ['#fff', '#cfe6f6', '#bfe8cf'][c], '#a9c2d0', .5, .8)
            inner += rect(x0 + 44, y0 + 46, 56, 12, '#eef7fb', '#b8d8e6', 1, 3)
        elif kind == 'cafe':
            inner += rect(x0 + 10, y0 + 16, w - 20, 11, '#d9b48a', '#b88b5c', 1, 3)
            inner += rect(x0 + 16, y0 + 18, 12, 7, '#4a3a30', rx=1.5) + circ(x0 + 40, y0 + 21.5, 2.4, '#fff', '#b88b5c', .6) + circ(x0 + 50, y0 + 21.5, 2.4, '#fff', '#b88b5c', .6)
            for tx, ty in ((x0 + 28, y0 + 46), (x0 + 72, y0 + 46), (x0 + 116, y0 + 46)):
                inner += circ(tx, ty, 6, '#fff', '#c9a77f', 1.1)
                for ox, oy in ((-10, 0), (10, 0), (0, -10), (0, 10)):
                    inner += circ(tx + ox, ty + oy, 2.6, '#e8cfa8', '#c9a77f', .6)
        aisle = [x0 + 20, y0 + 62, x0 + w - 20, lane_y - 6]
        co, pay_x = checkout(x0, lane_y + 8, w, lane_y + 11, 11, '#7cc493', '#ddd4c0')
        inner += co
    if not open_:
        inner = f'<g opacity=".5">{inner}</g>'
    s += inner + door
    label_fill = '#fff'
    s += pill(x0 + w / 2, y0 + 7, name, label_fill, stroke, '#2e8a52' if open_ else '#a39b88', lock=not open_, size=5.6)
    units_js.append({'open': open_, 'name': name, 'door': [dx, lane_y],
                     'lane': [x0 + w / 2, lane_y], 'aisle': aisle, 'pay': [pay_x, lane_y + 3]})
    return s

R1, R2, R3, RB = 186, 318, 450, 582
a(unit('clothes', 'Магазин вещей', 'L', R1, 126, False))
a(unit('grocery', 'Продукты', 'L', R2, RB - R2, True))
a(unit('pet', 'Зоомагазин', 'R', R1, 126, False))
a(unit('pharmacy', 'Аптека', 'R', R2, 126, False))
a(unit('cafe', 'Кафе', 'R', R3, RB - R3, False))

# вход снизу
a(rect(162, MY1 - 2, 36, 4, '#fff') + rect(164, MY1 - 1.5, 15, 3, '#bfe0f5', '#7aa6c8', .7, 1) + rect(181, MY1 - 1.5, 15, 3, '#bfe0f5', '#7aa6c8', .7, 1))

# ---------------- улица ----------------
SW0, SW1 = 590, 614
a(rect(-600, SW0, 1560, SW1 - SW0, 'url(#pavers)'))
a(f'<line x1="-600" y1="{SW0}" x2="960" y2="{SW0}" stroke="#ddd4c0" stroke-width="1"/>')
for lx in (40, 120, 240, 320):
    a(circ(lx, SW1 - 4, 2.2, '#fff', '#9aa3ad', 1))
for tx in (80, 280):
    a(rect(tx - 7, SW1 - 10, 14, 8, '#d8ceb8', rx=2) + circ(tx, SW1 - 6, 5.5, '#8fd08a', '#6db368', 1))
a(pill(180, MY1 + 8, 'ВХОД', '#e8735f', '#d45f4b', '#fff', size=5.4))
a(rect(-600, SW1, 1560, 38, '#cfd6e0'))
a(f'<line x1="-600" y1="{SW1 + .5}" x2="960" y2="{SW1 + .5}" stroke="#b9c2cf" stroke-width="1.5"/>')
a(f'<line x1="-600" y1="{SW1 + 19}" x2="960" y2="{SW1 + 19}" stroke="#fff" stroke-width="1.4" stroke-dasharray="10 10"/>')
for k in range(6):
    a(rect(166, SW1 + 3 + k * 6, 28, 3, '#fff', rx=.5))
a(rect(-600, SW1 + 38, 1560, 600, '#ece6d8'))
def car(cls, y, body):
    return (f'<g class="{cls}">' + rect(0, y, 26, 11, body, '#00000026', .8, 3.5) + rect(16, y + 1.8, 6, 7.4, '#dff1fb', rx=1.5)
            + rect(4, y + 1.8, 4, 7.4, '#dff1fb', rx=1.2) + '</g>')
a(car('car ca', SW1 + 5, '#f3c43e'))
a(car('car cb', SW1 + 23, '#4fcfc4'))

defs = f'''<defs>
<pattern id="sl1" x="0" y="4" width="9" height="24" patternUnits="userSpaceOnUse"><rect x="3" y="2.5" width="3" height="19" rx=".5" fill="#cbbd9e"/></pattern>
<pattern id="sl2" x="0" y="50" width="9" height="24" patternUnits="userSpaceOnUse"><rect x="3" y="2.5" width="3" height="19" rx=".5" fill="#cbbd9e"/></pattern>
<pattern id="tiles" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M14 0H0V14" fill="none" stroke="#f1ece2" stroke-width=".8"/></pattern>
<pattern id="pavers" width="18" height="12" patternUnits="userSpaceOnUse"><rect width="18" height="12" fill="#ece5d5"/><path d="M0 .5H18M.5 0V6M9.5 6V12M0 6.5H18" stroke="#ddd4c0" stroke-width=".8"/></pattern>
</defs>'''

scene = (f'<svg class="scene" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" font-family="Arial,sans-serif" aria-label="Вокзал и магазин, вид сверху">'
         + defs + ''.join(E) + '<g id="crowd"></g></svg>')

html = open(sys.argv[2], encoding='utf-8').read()
html = html.replace('%%SCENE%%', scene).replace('%%UNITS%%', json.dumps(units_js, ensure_ascii=False))
html = html.replace('%%SW%%', str((SW0 + SW1) / 2 - 2)).replace('%%ENTRY%%', str(MY1)).replace('%%W%%', str(W))
open(OUT, 'w', encoding='utf-8').write(html)
print('ok', len(html))
