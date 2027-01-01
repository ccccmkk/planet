import json,urllib.request,sys,os,concurrent.futures as cf
U={'User-Agent':'planet-game'};g=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=U),timeout=300).read()
for n in sys.argv[1:]:
    f=json.loads(g('https://api.polyhaven.com/files/'+n));x=f['gltf']['1k']['gltf'];D=f'/tmp/ph/m/{n}';os.makedirs(D+'/textures',exist_ok=True);open(f'{D}/{n}.gltf','wb').write(g(x['url']))
    def s(k): 
        p=f'{D}/{k}'; os.makedirs(os.path.dirname(p),exist_ok=True)
        if not os.path.exists(p): open(p,'wb').write(g(x['include'][k]['url']))
    with cf.ThreadPoolExecutor(4) as e: list(e.map(s,x['include']))
    print(n,flush=True)
