import {BookImage,BookOpen,Clapperboard,CodeXml,Folder,FolderOpen,Gamepad2,Tv} from 'lucide-react';
import {createElement} from 'react';
import {iconByName} from '@/lib/kachamak/icons';

const icons={anime:Tv,books:BookOpen,comics:BookImage,games:Gamepad2,movies:Clapperboard,software:CodeXml};

/** Existing collection names determine presentation only; custom folders stay folders. */
export function CollectionIcon({name,icon,className,open=false}:{name:string;icon?:string;className?:string;open?:boolean}) {
  const key=name.trim().toLocaleLowerCase() as keyof typeof icons;
  const Icon=iconByName(icon)??(Object.hasOwn(icons,key)?icons[key]:open?FolderOpen:Folder);
  return createElement(Icon, {className});
}
