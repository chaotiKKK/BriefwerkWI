"""Offline build with Android SDK 36, Python 3 and JDK 17+."""
from pathlib import Path
import subprocess as sp,os,shutil,sys,secrets,zipfile
os.chdir(Path(__file__).resolve().parent)
sdk=Path(os.environ['ANDROID_HOME'])
bt=sdk/'build-tools'/'36.0.0'
jar=sdk/'platforms'/'android-36'/'android.jar'
src=Path('app/src/main')
build=Path('out')
build.mkdir(exist_ok=True)
os.environ['ANDROID_USER_HOME']=str(build.resolve()/'android')
if 'JAVA_HOME' in os.environ:os.environ['PATH']=str(Path(os.environ['JAVA_HOME'])/'bin')+os.pathsep+os.environ['PATH']
def run(*a):sp.run(list(map(str,a)),check=True)
suffix='.exe' if os.name=='nt' else ''
def binary(b):return bt/(b+suffix)
for name in ['classes','dex']:
 p=build/name
 if p.exists():shutil.rmtree(p)
 p.mkdir()
manifest=build/'AndroidManifest.xml'
manifest.write_text((src/'AndroidManifest.xml').read_text('utf8').replace('<manifest ','<manifest package="de.briefwerk.wi" ',1),encoding='utf8')
run(binary('aapt2'),'compile','--dir',src/'res','-o',build/'res.zip')
run(binary('aapt2'),'link','-I',jar,'--manifest',manifest,'-A',src/'assets','--min-sdk-version','28','--target-sdk-version','36','--version-code','3','--version-name','1.2.0','-o',build/'base.apk',build/'res.zip')
run('javac','-encoding','UTF-8','--release','17','-classpath',jar,'-d',build/'classes',*list(src.glob('java/**/*.java')))
run('jar','cf',build/'classes.jar','-C',build/'classes','.')
run('java','-cp',bt/'lib'/'d8.jar','com.android.tools.r8.D8','--release','--min-api','28','--lib',jar,'--output',build/'dex',build/'classes.jar')
with zipfile.ZipFile(build/'base.apk','a') as z:
 for d in (build/'dex').glob('*.dex'):z.write(d,d.name)
run(binary('zipalign'),'-f','4',build/'base.apk',build/'aligned.apk')
secret=build/'signing-password'
key=build/'private.p12'
if not key.exists():
 secret.write_text(secrets.token_hex(32))
 run('keytool','-genkeypair','-keystore',key,'-storepass:file',secret,'-alias','briefwerk','-keyalg','RSA','-keysize','3072','-validity','7300','-dname','CN=Briefwerk WI local build')
signer=['java','-jar',bt/'lib'/'apksigner.jar']
apk=build/'Briefwerk-WI.apk'
run(*signer,'sign','--ks',key,'--ks-pass','file:'+str(secret),'--out',apk,build/'aligned.apk')
run(*signer,'verify','--verbose',apk)
run(binary('zipalign'),'-c','4',apk)
print(apk.resolve())
