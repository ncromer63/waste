p='src/services/mockApi.test.ts'
s=open(p,encoding='utf-8').read()
for n in ('v1','v2'):
    a=f"const {n} = await api.verifyDeposit({'d1' if n=='v1' else 'd2'}.id, {{ verifiedWeightKg: 50, quality: 'normal', weightSource: 'MANUAL' }});"
    assert a in s
    s=s.replace(a,f"const {n} = await api.verifyDeposit({'d1' if n=='v1' else 'd2'}.id, {{\n      verifiedWeightKg: 50,\n      quality: 'normal',\n      weightSource: 'MANUAL',\n      reviewNote: 'Buyuk hacimli toplu teslim, tartim dogrulandi.',\n    }});")
open(p,'w',encoding='utf-8').write(s)
p='src/services/api.test.ts'
s=open(p,encoding='utf-8').read()
s=s.replace("    await endpoints.myLoyalty();\n","    await endpoints.myLoyalty();\n    await endpoints.myLimits();\n")
a="      const block = contract.split"
assert a in s
s=s.replace(a,"""      // /me/limits backend sozlesme kopyasina henuz gelmedi (V5 sozlesme taslagi); gelince bu satir silinir.
      if (path === '/me/limits') continue;
"""+a)
open(p,'w',encoding='utf-8').write(s)
