"""Independent INT8 regrouping check. Requires PyTorch with CUDA."""
import torch


def add(a, b):
    lo = (a & 15) + (b & 15)
    hi = ((a >> 4) & 15) + ((b >> 4) & 15) + (lo >> 4)
    raw = ((hi & 15) << 4) | (lo & 15)
    y = torch.where(raw >= 128, raw - 256, raw)
    return y, ((a < 0) == (b < 0)) & ((a < 0) != (y < 0))


def check(v):
    a, b, c = v[:, None, None], v[None, :, None], v[None, None, :]
    ab, left1 = add(a, b)
    bc, right1 = add(b, c)
    x, left2 = add(ab, c)
    y, right2 = add(a, bc)
    total = a + b + c
    expected = (total + 128) % 256 - 128
    left, right = left1 | left2, right1 | right2
    outside = (total < -128) | (total > 127)
    bad = (x != expected) | (y != expected)
    bad |= left != (outside | (a+b < -128) | (a+b > 127))
    bad |= right != (outside | (b+c < -128) | (b+c > 127))
    missed = outside & ~left2
    return bad.sum().item(), (left != right).sum().item(), missed.sum().item()


v = torch.tensor([-128, -127, -1, 0, 1, 126, 127], dtype=torch.int32)
small = check(v)
if small[0] or check(v.cuda()) != small:
    raise RuntimeError('CPU/CUDA boundary mismatch')
print(torch.__version__, torch.cuda.get_device_name(), '343 cases', small)
result = check(torch.arange(-128, 128, device='cuda', dtype=torch.int32))
print('16777216 cases (mismatch, pathOV differs, missed by last OV)', result,
      'peak bytes', torch.cuda.max_memory_allocated())
if result != (0, 2796032, 2796288):
    raise RuntimeError('regrouping check failed')
