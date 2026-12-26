// =================================================================================================
// CBTIS 011 — JEFE FINAL DIO [2/6]: MODELOS 3D HD (DIO, THE WORLD, ROAD ROLLER, ALTAR)
// =================================================================================================
window.DIO_MODELS = (() => {
  let texCache = null;

  function makeCanvasTex(w, h, drawFn) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function getTextures() {
    if (texCache) return texCache;

    // Textura metálica industrial rayada amarillo/negro para la Aplanadora (Road Roller)
    const hazardTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#f4b400';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#181410';
      for (let i = -h; i < w + h; i += 44) {
        ctx.beginPath();
        ctx.moveTo(i, 0); ctx.lineTo(i + 20, 0);
        ctx.lineTo(i - h + 20, h); ctx.lineTo(i - h, h);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);
    });

    // Textura de tela dorada satinada para DIO / The World
    const goldClothTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#ffd43b');
      g.addColorStop(0.5, '#f59f00');
      g.addColorStop(1, '#e67700');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 16) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
    });

    // Textura de reloj romano dorado para el Altar de DIO
    const clockFaceTex = makeCanvasTex(512, 512, (ctx, w, h) => {
      const cx = w / 2, cy = h / 2, r = w * 0.46;
      ctx.fillStyle = '#0d0614';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 12;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.stroke();

      const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 38px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      romans.forEach((txt, i) => {
        const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
        ctx.fillText(txt, cx + Math.cos(ang) * r * 0.87, cy + Math.sin(ang) * r * 0.87);
      });

      // Engranaje decorativo interno
      ctx.strokeStyle = '#9d4edd';
      ctx.lineWidth = 6;
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 45, cy + Math.sin(ang) * 45);
        ctx.lineTo(cx + Math.cos(ang) * r * 0.72, cy + Math.sin(ang) * r * 0.72);
        ctx.stroke();
      }
    });

    texCache = { hazardTex, goldClothTex, clockFaceTex };
    return texCache;
  }

  // Corazón verde icónico de DIO y The World
  function makeHeartBadge(scale = 1.0, hex = 0x06d6a0) {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.09);
    shape.bezierCurveTo(0.11, 0.0, 0.14, 0.13, 0.05, 0.15);
    shape.bezierCurveTo(0.01, 0.16, 0, 0.11, 0, 0.09);
    shape.bezierCurveTo(0, 0.11, -0.01, 0.16, -0.05, 0.15);
    shape.bezierCurveTo(-0.14, 0.13, -0.11, 0.0, 0, -0.09);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false });
    const mat = new THREE.MeshStandardMaterial({ color: hex, emissive: 0x044c36, roughness: 0.3, metalness: 0.4 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.setScalar(scale);
    return mesh;
  }

  // ==================== 1. MODELO 3D DE DIO (STARDUST CRUSADERS + HIGH DIO) ====================
  function buildDioMesh() {
    const tex = getTextures();
    const root = new THREE.Group();
    const bodyWrap = new THREE.Group();
    root.add(bodyWrap);

    const goldMat = new THREE.MeshStandardMaterial({ map: tex.goldClothTex, roughness: 0.42, metalness: 0.25 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.55, metalness: 0.15 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4dcc4, roughness: 0.62 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0x3a2600, roughness: 0.35 });
    const eyeNormalMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
    const eyeRedMat = new THREE.MeshBasicMaterial({ color: 0xff0033 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.25, metalness: 0.85 });

    // Piernas largas con pantalones dorados y botas puntiagudas
    const makeLeg = (side) => {
      const lg = new THREE.Group();
      lg.position.set(side * 0.22, 0.98, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.94, 10), goldMat);
      thigh.position.y = -0.47;
      thigh.castShadow = true;
      lg.add(thigh);

      // Rodillera de corazón verde
      const kneeHeart = makeHeartBadge(0.95);
      kneeHeart.position.set(0, -0.46, 0.13);
      lg.add(kneeHeart);

      // Bota dorada estilo elfo/vampiro puntiaguda
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.44), metalMat);
      boot.position.set(0, -0.88, 0.11);
      lg.add(boot);
      const toe = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 6), metalMat);
      toe.rotation.x = Math.PI / 2 - 0.32;
      toe.position.set(0, -0.85, 0.38);
      lg.add(toe);
      return lg;
    };
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    bodyWrap.add(leftLeg, rightLeg);

    // Torso superior (camiseta negra ajustada + chaqueta dorada abierta + cinturón de corazones)
    const upper = new THREE.Group();
    upper.position.set(0, 1.0, 0);
    bodyWrap.add(upper);

    // Cinturón verde y oro con hebilla de corazón
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.42), blackMat);
    belt.position.y = 0.08;
    upper.add(belt);
    const beltHeart = makeHeartBadge(1.25);
    beltHeart.position.set(0, 0.08, 0.21);
    upper.add(beltHeart);

    // Pecho negro musculoso
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.78, 0.38), blackMat);
    chest.position.y = 0.52;
    chest.castShadow = true;
    upper.add(chest);

    // Chaqueta amarilla dorada abierta (solapas y espalda) — se oculta en HIGH DIO
    const jacketGroup = new THREE.Group();
    const jacketBack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.84, 0.16), goldMat);
    jacketBack.position.set(0, 0.52, -0.16);
    jacketGroup.add(jacketBack);
    [-0.27, 0.27].forEach(sx => {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.84, 0.44), goldMat);
      lapel.position.set(sx, 0.52, 0.02);
      jacketGroup.add(lapel);
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), goldMat);
      pad.scale.set(1.25, 0.75, 1.1);
      pad.position.set(sx * 1.45, 0.88, 0);
      jacketGroup.add(pad);
    });
    // Faldones de la chaqueta
    const coatTail = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.52, 0.14), goldMat);
    coatTail.position.set(0, -0.08, -0.18);
    coatTail.rotation.x = 0.18;
    jacketGroup.add(coatTail);
    upper.add(jacketGroup);

    // Tirantes dorados (se lucen más en modo HIGH DIO)
    [-0.18, 0.18].forEach(sx => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.41), metalMat);
      strap.position.set(sx, 0.52, 0.0);
      upper.add(strap);
    });

    // Brazos articulados con brazaletes dorados
    const makeArm = (side) => {
      const ag = new THREE.Group();
      ag.position.set(side * 0.48, 0.82, 0);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.56, 10), goldMat);
      sleeve.position.y = -0.28;
      ag.add(sleeve);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.12, 10), metalMat);
      cuff.position.y = -0.58;
      ag.add(cuff);
      const fist = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.17), skinMat);
      fist.position.y = -0.72;
      ag.add(fist);
      return ag;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    upper.add(leftArm, rightArm);

    // Cabeza con diadema de corazón verde, ojos penetrantes y pelo rubio puntiagudo
    const headG = new THREE.Group();
    headG.position.set(0, 1.02, 0);
    upper.add(headG);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 8), skinMat);
    neck.position.y = -0.06;
    headG.add(neck);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.42), skinMat);
    head.position.y = 0.18;
    head.castShadow = true;
    headG.add(head);

    // Ojos de DIO (se tornan rojo sangre al atacar con Space Ripper o en High DIO)
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.04), eyeNormalMat);
    eyeL.position.set(-0.1, 0.21, 0.21);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    headG.add(eyeL, eyeR);

    // Diadema dorada con corazón verde en la frente
    const headband = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.075, 0.45), metalMat);
    headband.position.set(0, 0.31, 0);
    headG.add(headband);
    const foreheadHeart = makeHeartBadge(0.75);
    foreheadHeart.position.set(0, 0.30, 0.22);
    headG.add(foreheadHeart);

    // Cabello rubio icónico (espigas estilo JoJo + mechones extra para HIGH DIO)
    const hairNormal = new THREE.Group();
    const hairBase = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.18, 0.48), hairMat);
    hairBase.position.set(0, 0.41, -0.02);
    hairNormal.add(hairBase);
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 5), hairMat);
      spike.position.set(Math.cos(ang) * 0.2, 0.44 + (i % 2) * 0.06, Math.sin(ang) * 0.2 - 0.02);
      spike.rotation.z = -Math.cos(ang) * 0.55;
      spike.rotation.x = Math.sin(ang) * 0.45;
      hairNormal.add(spike);
    }
    headG.add(hairNormal);

    // Cabello ultra erizado para Fase 4: HIGH DIO ("Saikou ni High!")
    const hairHigh = new THREE.Group();
    hairHigh.visible = false;
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.56, 5), hairMat);
      sp.position.set(Math.cos(ang) * 0.18, 0.52 + (i % 3) * 0.07, Math.sin(ang) * 0.18 - 0.03);
      sp.rotation.z = -Math.cos(ang) * 0.72;
      sp.rotation.x = Math.sin(ang) * 0.65;
      hairHigh.add(sp);
    }
    headG.add(hairHigh);

    // Aura vampírica dorada/púrpura alrededor de DIO
    const auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.045, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.75 })
    );
    auraRing.rotation.x = Math.PI / 2;
    auraRing.position.y = 0.14;
    bodyWrap.add(auraRing);

    const auraInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.035, 6, 24),
      new THREE.MeshBasicMaterial({ color: 0x9d4edd, transparent: true, opacity: 0.75 })
    );
    auraInner.rotation.x = Math.PI / 2;
    auraInner.position.y = 0.22;
    bodyWrap.add(auraInner);

    const dioLight = new THREE.PointLight(0xffd166, 2.6, 14);
    dioLight.position.set(0, 1.9, 0.4);
    bodyWrap.add(dioLight);

    bodyWrap.scale.setScalar(1.26);

    function setHighMode(enabled) {
      jacketGroup.visible = !enabled;
      hairNormal.visible = !enabled;
      hairHigh.visible = enabled;
      eyeL.material = enabled ? eyeRedMat : eyeNormalMat;
      eyeR.material = enabled ? eyeRedMat : eyeNormalMat;
      auraRing.material.color.setHex(enabled ? 0xff0044 : 0xffd166);
      dioLight.color.setHex(enabled ? 0xff1e56 : 0xffd166);
      dioLight.intensity = enabled ? 4.2 : 2.6;
    }

    function setEyeGlow(red) {
      eyeL.material = red ? eyeRedMat : eyeNormalMat;
      eyeR.material = red ? eyeRedMat : eyeNormalMat;
    }

    return {
      root, bodyWrap, upper, headG, leftArm, rightArm, leftLeg, rightLeg,
      auraRing, auraInner, dioLight, setHighMode, setEyeGlow
    };
  }

  // ==================== 2. MODELO 3D DEL STAND: THE WORLD (ZA WARUDO) ====================
  function buildTheWorldMesh() {
    const tex = getTextures();
    const root = new THREE.Group();

    const goldArmor = new THREE.MeshStandardMaterial({
      map: tex.goldClothTex,
      color: 0xffd43b,
      emissive: 0x4a3200,
      roughness: 0.28,
      metalness: 0.78,
      transparent: true,
      opacity: 0.92
    });
    const darkGold = new THREE.MeshStandardMaterial({
      color: 0x6b4c00,
      roughness: 0.4,
      metalness: 0.6,
      transparent: true,
      opacity: 0.92
    });
    const tankMat = new THREE.MeshStandardMaterial({
      color: 0xd8e2dc,
      roughness: 0.22,
      metalness: 0.92,
      transparent: true,
      opacity: 0.92
    });
    const eyeGlow = new THREE.MeshBasicMaterial({ color: 0xff002b });

    // Torso ancho y musculoso estilo Stand Parte 3
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.98, 0.56), goldArmor);
    torso.position.y = 1.65;
    root.add(torso);

    // Correas cruzadas en el pecho (arnés del Stand)
    [-0.28, 0.28].forEach(sx => {
      const harness = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.02, 0.60), darkGold);
      harness.position.set(sx, 1.65, 0);
      root.add(harness);
    });

    // Tanques gemelos de oxígeno en la espalda (detalle clave de The World)
    [-0.24, 0.24].forEach(tx => {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.88, 12), tankMat);
      tank.position.set(tx, 1.68, -0.40);
      root.add(tank);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), tankMat);
      cap.position.set(tx, 2.12, -0.40);
      root.add(cap);
    });

    // Cinturón con gran corazón verde
    const waist = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.48), darkGold);
    waist.position.y = 1.05;
    root.add(waist);
    const waistHeart = makeHeartBadge(1.65);
    waistHeart.position.set(0, 1.05, 0.26);
    root.add(waistHeart);

    // Piernas semitransparentes flotantes
    [-0.28, 0.28].forEach(lx => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.92, 10), goldArmor);
      leg.position.set(lx, 0.48, 0);
      root.add(leg);
      const kh = makeHeartBadge(1.05);
      kh.position.set(lx, 0.52, 0.16);
      root.add(kh);
    });

    // Cabeza con casco faraónico triangular icónico de The World
    const headG = new THREE.Group();
    headG.position.set(0, 2.38, 0);
    root.add(headG);

    const face = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.44), darkGold);
    headG.add(face);
    const helmet = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.68, 4), goldArmor);
    helmet.rotation.y = Math.PI / 4;
    helmet.position.set(0, 0.28, -0.02);
    headG.add(helmet);
    const chinHeart = makeHeartBadge(0.75);
    chinHeart.position.set(0, -0.18, 0.23);
    headG.add(chinHeart);
    [-0.11, 0.11].forEach(ex => {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.04), eyeGlow);
      e.position.set(ex, 0.04, 0.23);
      headG.add(e);
    });

    // Brazos colosales con hombreras y puños de combate (para animar MUDA MUDA)
    const makeStandArm = (side) => {
      const g = new THREE.Group();
      g.position.set(side * 0.74, 2.02, 0);
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), goldArmor);
      g.add(shoulder);
      const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.72, 10), goldArmor);
      bicep.position.y = -0.38;
      g.add(bicep);
      const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.28), tankMat);
      gauntlet.position.y = -0.82;
      g.add(gauntlet);
      // Reloj de pulsera/emblema en el dorso de la mano
      const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
      knuckle.position.set(0, -0.84, 0.14);
      g.add(knuckle);
      return g;
    };
    const leftArm = makeStandArm(-1);
    const rightArm = makeStandArm(1);
    root.add(leftArm, rightArm);

    // Anillo temporal holográfico detrás del Stand
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.045, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.55 })
    );
    halo.position.set(0, 1.75, -0.55);
    root.add(halo);

    root.scale.setScalar(1.25);
    root.visible = false;

    return { root, leftArm, rightArm, halo };
  }

  // ==================== 3. APLANADORA 3D GIGANTE ("ROADA ROLLA DA!!") ====================
  function buildRoadRollerMesh() {
    const tex = getTextures();
    const g = new THREE.Group();

    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffc300, roughness: 0.38, metalness: 0.45 });
    const hazardMat = new THREE.MeshStandardMaterial({ map: tex.hazardTex, roughness: 0.45, metalness: 0.3 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x6c757d, roughness: 0.32, metalness: 0.85 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x00b4d8, transparent: true, opacity: 0.45, roughness: 0.1 });

    // Chasis principal amarillo industrial
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.75, 5.2), yellowMat);
    chassis.position.set(0, 1.9, -0.8);
    chassis.castShadow = true;
    g.add(chassis);

    // Parachoques con franjas de peligro negras/amarillas
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.65, 0.6), hazardMat);
    bumper.position.set(0, 1.35, -3.5);
    g.add(bumper);

    // Cabina del conductor elevada
    const cabBase = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.9, 2.4), glassMat);
    cabBase.position.set(0, 3.65, -1.6);
    g.add(cabBase);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.28, 2.8), yellowMat);
    cabRoof.position.set(0, 4.68, -1.6);
    g.add(cabRoof);

    // Pilares de la cabina
    [[-1.45, -0.5], [1.45, -0.5], [-1.45, -2.7], [1.45, -2.7]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.95, 0.22), darkMat);
      p.position.set(px, 3.65, pz);
      g.add(p);
    });

    // Tubo de escape vertical grueso
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 10), darkMat);
    exhaust.position.set(1.35, 3.4, 0.85);
    g.add(exhaust);

    // GRAN RODILLO APISONADOR DELANTERO DE ACERO
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 4.4, 22), steelMat);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 1.42, 2.65);
    drum.castShadow = true;
    g.add(drum);

    // Brazos laterales sujetando el tambor
    [-2.32, 2.32].forEach(ax => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 2.6), yellowMat);
      arm.position.set(ax, 1.55, 1.85);
      g.add(arm);
    });

    // Ruedas traseras pesadas
    [-2.15, 2.15].forEach(wx => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.95, 16), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 1.22, -2.1);
      g.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.0, 10), yellowMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 1.22, -2.1);
      g.add(hub);
    });

    // Faros delanteros encendidos
    [-1.25, 1.25].forEach(lx => {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
      lamp.position.set(lx, 2.35, 1.85);
      g.add(lamp);
    });

    g.userData = { drum };
    return g;
  }

  // ==================== 4. CUCHILLO METÁLICO 3D ("CHECKMATE DA!") ====================
  function buildKnifeMesh() {
    const g = new THREE.Group();
    const blade = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.88, 4),
      new THREE.MeshStandardMaterial({ color: 0xf8f9fa, emissive: 0x3b4d61, roughness: 0.15, metalness: 0.95 })
    );
    blade.rotation.x = Math.PI / 2;
    blade.position.z = 0.25;
    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.06, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.85 })
    );
    guard.position.z = -0.18;
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.34, 6),
      new THREE.MeshStandardMaterial({ color: 0x1b1b22 })
    );
    handle.rotation.x = Math.PI / 2;
    handle.position.z = -0.36;
    const trail = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 1.15),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    trail.rotation.x = Math.PI / 2;
    trail.position.z = -0.1;
    g.add(blade, guard, handle, trail);
    g.scale.setScalar(1.35);
    return g;
  }

  // ==================== 5. ALTAR DEL RELOJ DORADO EN EL CAMPUS ====================
  function buildDioAltar(pos) {
    const tex = getTextures();
    const g = new THREE.Group();
    g.position.copy(pos);

    const floorClock = new THREE.Mesh(
      new THREE.CircleGeometry(5.6, 40),
      new THREE.MeshStandardMaterial({
        map: tex.clockFaceTex,
        emissive: 0x261438,
        roughness: 0.35,
        metalness: 0.65
      })
    );
    floorClock.rotation.x = -Math.PI / 2;
    floorClock.position.y = 0.09;
    g.add(floorClock);

    // 4 columnas egipcias/doradas rodeando el reloj (sin bloquear el paso)
    const colMat = new THREE.MeshStandardMaterial({ color: 0x241634, roughness: 0.5, metalness: 0.4 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0x452d00, roughness: 0.25, metalness: 0.85 });
    [[-5.2, -5.2], [5.2, -5.2], [-5.2, 5.2], [5.2, 5.2]].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 4.4, 8), colMat);
      col.position.set(cx, 2.2, cz);
      col.castShadow = true;
      g.add(col);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), trimMat);
      orb.position.set(cx, 4.85, cz);
      g.add(orb);
    });

    const altarLight = new THREE.PointLight(0xffd166, 2.8, 22);
    altarLight.position.set(0, 4.5, 0);
    g.add(altarLight);

    return { group: g, floorClock };
  }

  return {
    getTextures,
    buildDioMesh,
    buildTheWorldMesh,
    buildRoadRollerMesh,
    buildKnifeMesh,
    buildDioAltar
  };
})();