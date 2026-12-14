# 校验包内全部 YAML：python Test/validate_yaml.py
import sys, pathlib, yaml
root = pathlib.Path(__file__).resolve().parent.parent
bad = 0
for p in sorted(root.glob('Config/*.yaml')):
    try:
        yaml.safe_load(p.read_text(encoding='utf-8'))
        print('OK  ', p.name)
    except Exception as e:
        bad += 1
        print('FAIL', p.name, e)
sys.exit(1 if bad else 0)
