// 컴퓨터가 생각하는 동안 화면이 멈추지 않게 따로 돌린다
import {think} from './omok-rules.js?v=101';
onmessage=e=>{const{id,m,level}=e.data;postMessage({id,i:think(m,level)})};
