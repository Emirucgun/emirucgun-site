// The tram: an orange Torino tram with a cream band, a pantograph and two headlights.
// Its nose points along local +x.
import * as THREE from 'three';

const lambert = (color) => new THREE.MeshLambertMaterial({ color });

function part(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

export function createTram() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  const orange = lambert('#e8731c'), cream = lambert('#f4e8d2'), dark = lambert('#2d3136');
  const glass = new THREE.MeshStandardMaterial({ color: '#2a3c4c', roughness: .15, metalness: .6 });

  body.add(part(10.4, 1.5, 2.6, orange, 0, 1.25, 0));            // lower body
  body.add(part(10.5, .32, 2.66, cream, 0, 2.1, 0));             // cream band
  body.add(part(10.2, 1.15, 2.5, glass, 0, 2.85, 0));             // window strip
  for (let i = -4; i <= 4; i += 1.6) body.add(part(.18, 1.16, 2.56, orange, i, 2.85, 0));  // pillars
  body.add(part(10.4, .4, 2.6, orange, 0, 3.6, 0));               // upper band
  body.add(part(9.6, .3, 2.3, cream, 0, 3.95, 0));                // roof
  // rounded ends
  for (const s of [-1, 1]) {
    const end = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 3, 12, 1, false, 0, Math.PI), orange);
    end.position.set(s * 5.2, 2.3, 0);
    end.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    end.scale.set(1, 1, .32);
    end.castShadow = true;
    body.add(end);
  }
  body.add(part(8.6, .6, 2.2, dark, 0, .35, 0));                  // bogies
  // pantograph
  const arm1 = part(.1, 1.6, .1, dark, 0, 4.7, 0); arm1.rotation.z = .55;
  const arm2 = part(.1, 1.6, .1, dark, .5, 5.5, 0); arm2.rotation.z = -.55;
  body.add(arm1, arm2, part(.12, .08, 1.6, dark, .2, 6.2, 0));
  // headlights (lit at night)
  const lightMat = new THREE.MeshBasicMaterial({ color: '#fff4d1' });
  const lights = new THREE.Group();
  for (const s of [-1, 1]) for (const zz of [-.75, .75]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), lightMat);
    l.position.set(s * 5.62, 1.4, zz);
    lights.add(l);
  }
  body.add(lights);
  g.add(body);
  return { group: g, body, lightMat };
}
