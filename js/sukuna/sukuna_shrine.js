// =================================================================================================
// CBTIS 011 — MÓDULO SUKUNA [2/5]: RELICARIO MALDITO + LUNA DE SANGRE + RAYOS + CLEAVE WEB 3D
// =================================================================================================
window.SUKUNA_SHRINE = (() => {
  let cachedTextures = null;
  let cursedBolts3D = [];
  let cleaveWebs3D = [];

  function makeCanvasTex(w, h, drawFn) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    drawFn(cv.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function getTextures() {
    if (cachedTextures) return cachedTextures;

    const roofTex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#140c10'; ctx.fillRect(0, 0, w, h);
      const cols = 16, rows = 14, cw = w / cols, rh = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ox = (r % 2) * (cw * 0.5);
          ctx.fillStyle = (c + r) % 2 === 0 ? '#23171d' : '#1b1116';
          ctx.fillRect(c * cw + ox, r * rh, cw - 2, rh - 2);
          ctx.strokeStyle = '#5e4b4f'; ctx.lineWidth = 2;
          ctx.strokeRect(c * cw + ox, r * rh, cw - 2, rh - 2);
          ctx.fillStyle = '#3c2b31';
          ctx.beginPath(); ctx.arc(c * cw + ox + cw * 0.5, (r + 1) * rh - 3, cw * 0.32, 0, Math.PI); ctx.fill();
        }
      }
    });
    roofTex.repeat.set(3, 2);

    const boneTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#d8cfc0'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(60,20,25,0.12)' : 'rgba(20,10,12,0.09)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 4 + Math.random() * 24, 2 + Math.random() * 4);
      }
      ctx.strokeStyle = 'rgba(18, 8, 10, 0.45)'; ctx.lineWidth = 1.5;
      for (let k = 0; k < 18; k++) {
        let x = Math.random() * w, y = Math.random() * h;
        ctx.beginPath(); ctx.moveTo(x, y);
        for (let s = 0; s < 4; s++) { x += (Math.random() - 0.5) * 32; y += (Math.random() - 0.5) * 32; ctx.lineTo(x, y); }
        ctx.stroke();
      }
    });

    const hornTex = makeCanvasTex(256, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#12080b'); g.addColorStop(0.55, '#3b2429'); g.addColorStop(1, '#c9b8a3');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 4;
      for (let y = 0; y < h; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + 4); ctx.stroke(); }
    });

    const waterTex = makeCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#050103'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 24; i++) {
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 0, 60, 0.25)' : 'rgba(157, 78, 221, 0.28)';
        ctx.lineWidth = 2 + Math.random() * 4;
        ctx.beginPath(); ctx.arc(w / 2, h / 2, 22 + i * 11, 0, Math.PI * 2); ctx.stroke();
      }
    });

    cachedTextures = { roofTex, boneTex, hornTex, waterTex };
    return cachedTextures;
  }

  function buildCurvedHorn(points, baseRadius, mat) {
    const curve = new THREE.CatmullRomCurve3(points);
    const segs = 14, g = new THREE.Group(), pts = curve.getPoints(segs);
    for (let i = 0; i < segs; i++) {
      const p0 = pts[i], p1 = pts[i + 1], t0 = i / segs, t1 = (i + 1) / segs;
      const r0 = Math.max(0.02, baseRadius * (1 - t0 * 0.92)), r1 = Math.max(0.01, baseRadius * (1 - t1 * 0.96));
      const dir = new THREE.Vector3().subVectors(p1, p0), len = dir.length();
      if (len < 0.001) continue;
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len * 1.12, 8), mat);
      cyl.position.copy(p0).add(p1).multiplyScalar(0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      g.add(cyl);
    }
    return g;
  }

  function buildBovineSkull(boneMat, hornMat, darkMat, scale = 1.0) {
    const g = new THREE.Group();
    const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 1.05), boneMat); cranium.position.set(0, 0.35, 0); g.add(cranium);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.45, 1.15), boneMat); snout.position.set(0, 0.14, 0.85); snout.rotation.x = 0.22; g.add(snout);
    const noseHole = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.3), darkMat); noseHole.position.set(0, 0.12, 1.34); g.add(noseHole);
    [-0.36, 0.36].forEach(side => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), darkMat); eye.position.set(side, 0.34, 0.34); g.add(eye);
      const s = Math.sign(side);
      g.add(buildCurvedHorn([
        new THREE.Vector3(s * 0.42, 0.58, -0.1), new THREE.Vector3(s * 1.05, 0.82, 0.15),
        new THREE.Vector3(s * 1.38, 1.35, 0.48), new THREE.Vector3(s * 1.18, 1.92, 0.65)
      ], 0.16, hornMat));
    });
    g.scale.setScalar(scale);
    return g;
  }

  function buildMouthArch(boneMat, gumMat, darkMat, woodMat) {
    const g = new THREE.Group();
    [-2.45, 2.45].forEach(px => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.75, 5.2, 0.85), woodMat); p.position.set(px, 2.6, 0); g.add(p); });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.72, 1.15), woodMat); lintel.position.set(0, 5.15, 0.1); g.add(lintel);
    const abyss = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.4, 0.65), darkMat); abyss.position.set(0, 2.4, -0.25); g.add(abyss);
    const upperGum = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.42, 10, 18, Math.PI), gumMat); upperGum.position.set(0, 3.05, 0.22); g.add(upperGum);
    const lowerGum = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.36, 10, 16, Math.PI), gumMat); lowerGum.rotation.z = Math.PI; lowerGum.position.set(0, 1.65, 0.22); g.add(lowerGum);
    for (let i = 0; i < 8; i++) {
      const a = 0.22 + (i / 7) * (Math.PI - 0.44);
      const tUp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.38), boneMat);
      tUp.position.set(Math.cos(a) * 1.62, 3.05 + Math.sin(a) * 1.55 - 0.28, 0.36); tUp.rotation.z = a - Math.PI / 2; g.add(tUp);
      const tDn = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.34), boneMat);
      tDn.position.set(Math.cos(a) * 1.52, 1.65 - Math.sin(a) * 1.38 + 0.24, 0.34); tDn.rotation.z = -(a - Math.PI / 2); g.add(tDn);
    }
    const tongue = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 10), gumMat); tongue.scale.set(1.2, 0.55, 0.9); tongue.position.set(0, 1.0, 0.05); g.add(tongue);
    return g;
  }

  function buildHornedRoof(roofMat, woodMat, hornMat, boneMat, gumMat) {
    const g = new THREE.Group();
    const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 3.6, 4), roofMat); lowerRoof.rotation.y = Math.PI / 4; lowerRoof.position.y = 1.6; g.add(lowerRoof);
    for (let i = 0; i < 4; i++) {
      const eave = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.45, 0.55), woodMat);
      const ang = (i * Math.PI) / 2; eave.position.set(Math.sin(ang) * 5.6, -0.1, Math.cos(ang) * 5.6); eave.rotation.y = ang; g.add(eave);
    }
    const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(6.3, 3.4, 4), roofMat); upperRoof.rotation.y = Math.PI / 4; upperRoof.position.y = 4.4; g.add(upperRoof);
    const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.05, 1.35), woodMat); ridgeBeam.position.y = 5.85; g.add(ridgeBeam);
    const fleshMass = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 1), gumMat); fleshMass.scale.set(1.8, 0.95, 1.0); fleshMass.position.set(0, 6.2, 0); g.add(fleshMass);
    [-2.4, -0.85, 0.85, 2.4].forEach((hx, idx) => {
      const dir = hx < 0 ? -1 : 1, tall = idx === 1 || idx === 2 ? 5.8 : 4.4;
      g.add(buildCurvedHorn([
        new THREE.Vector3(hx, 6.1, 0), new THREE.Vector3(hx + dir * 0.9, 6.1 + tall * 0.38, -0.35),
        new THREE.Vector3(hx + dir * 1.75, 6.1 + tall * 0.78, 0.25), new THREE.Vector3(hx + dir * 0.55, 6.1 + tall, 0.85)
      ], 0.62, hornMat));
    });
    [[5.4, 5.4], [-5.4, 5.4], [5.4, -5.4], [-5.4, -5.4]].forEach(([cx, cz]) => {
      const sx = Math.sign(cx), sz = Math.sign(cz);
      g.add(buildCurvedHorn([
        new THREE.Vector3(cx, 0.1, cz), new THREE.Vector3(cx + sx * 1.4, 0.9, cz + sz * 1.4),
        new THREE.Vector3(cx + sx * 2.1, 2.5, cz + sz * 2.1), new THREE.Vector3(cx + sx * 1.5, 4.1, cz + sz * 1.5)
      ], 0.36, hornMat));
    });
    [-3.1, 0, 3.1].forEach(sx => { const ms = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), boneMat); ms.position.set(sx, 5.75, 0.95); g.add(ms); });
    return g;
  }

  function createDomainSceneObjects(originPos, forwardDir) {
    cleanupDomainFX();
    const tex = getTextures();
    const root = new THREE.Group();

    const boneMat = new THREE.MeshStandardMaterial({ map: tex.boneTex, roughness: 0.78, metalness: 0.08 });
    const hornMat = new THREE.MeshStandardMaterial({ map: tex.hornTex, roughness: 0.52, metalness: 0.22 });
    const roofMat = new THREE.MeshStandardMaterial({ map: tex.roofTex, roughness: 0.65, metalness: 0.15 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x1e0e14, roughness: 0.72, metalness: 0.1 });
    const gumMat  = new THREE.MeshStandardMaterial({ color: 0x6b0816, emissive: 0x2a0006, roughness: 0.38 });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x030002 });

    // 1. Cúpula de vacío abisal
    const voidDome = new THREE.Mesh(new THREE.SphereGeometry(168, 24, 18), new THREE.MeshBasicMaterial({ color: 0x030006, side: THREE.BackSide }));
    voidDome.position.copy(originPos);
    root.add(voidDome);

    // 2. LUNA DE SANGRE / ECLIPSE MALDITO 3D elevándose detrás del Relicario
    const eclipseGroup = new THREE.Group();
    const eclipsePos = originPos.clone().addScaledVector(forwardDir, -48);
    eclipseGroup.position.set(eclipsePos.x, originPos.y + 6, eclipsePos.z);
    eclipseGroup.lookAt(originPos.x, originPos.y + 10, originPos.z);

    const bloodHalo = new THREE.Mesh(
      new THREE.RingGeometry(11.5, 16.5, 48),
      new THREE.MeshBasicMaterial({ color: 0xff003c, transparent: true, opacity: 0.88, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const violetHalo = new THREE.Mesh(
      new THREE.RingGeometry(15.5, 22.0, 48),
      new THREE.MeshBasicMaterial({ color: 0x9d4edd, transparent: true, opacity: 0.45, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const blackCore = new THREE.Mesh(
      new THREE.CircleGeometry(11.8, 48),
      new THREE.MeshBasicMaterial({ color: 0x060008, side: THREE.DoubleSide })
    );
    blackCore.position.z = 0.2;
    eclipseGroup.add(violetHalo, bloodHalo, blackCore);
    root.add(eclipseGroup);

    // 3. Mar de sangre negra reflectante + anillos expansivos
    const waterMesh = new THREE.Mesh(
      new THREE.CircleGeometry(142, 48),
      new THREE.MeshStandardMaterial({ map: tex.waterTex, color: 0x160208, emissive: 0x1a0008, roughness: 0.12, metalness: 0.85, transparent: true, opacity: 0.96 })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(originPos.x, originPos.y + 0.06, originPos.z);
    root.add(waterMesh);

    const rippleRings = [];
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(3.2 + i * 3.8, 3.6 + i * 3.8, 48),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff003c : 0xb5179e, transparent: true, opacity: 0.6 - i * 0.08, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(originPos.x, originPos.y + 0.11, originPos.z);
      root.add(ring);
      rippleRings.push(ring);
    }

    // 4. 24 ROCAS Y ESCOMBROS OSCUROS LEVITANDO EN ÓRBITA POR PRESIÓN MALDITA
    const floatingDebris = [];
    const debrisMat = new THREE.MeshStandardMaterial({ color: 0x190b14, emissive: 0x26000c, roughness: 0.85 });
    for (let i = 0; i < 24; i++) {
      const dMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + Math.random() * 0.95, 0), debrisMat);
      const ang = (i / 24) * Math.PI * 2;
      const rad = 10 + Math.random() * 18;
      const baseY = originPos.y + 2.0 + Math.random() * 12;
      dMesh.position.set(originPos.x + Math.cos(ang) * rad, baseY, originPos.z + Math.sin(ang) * rad);
      dMesh.userData = { ang, rad, baseY, orbSpd: (i % 2 === 0 ? 1 : -1) * (0.18 + Math.random() * 0.25), phase: Math.random() * Math.PI * 2 };
      root.add(dMesh);
      floatingDebris.push(dMesh);
    }

    // 5. EL RELICARIO MALDITO
    const shrine = new THREE.Group();
    const shrinePos = originPos.clone().addScaledVector(forwardDir, -13.5);
    shrine.position.set(shrinePos.x, originPos.y - 18.0, shrinePos.z);
    shrine.rotation.y = Math.atan2(forwardDir.x, forwardDir.z);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 7.6, 3.2, 10), woodMat); plinth.position.y = 1.6; shrine.add(plinth);
    [
      { count: 16, r: 6.4, y: 0.75, sc: 1.12 },
      { count: 12, r: 5.2, y: 1.95, sc: 0.98 },
      { count: 8,  r: 4.1, y: 2.95, sc: 0.85 }
    ].forEach(tier => {
      for (let i = 0; i < tier.count; i++) {
        const ang = (i / tier.count) * Math.PI * 2 + tier.y * 0.4;
        const skull = buildBovineSkull(boneMat, hornMat, darkMat, tier.sc);
        skull.position.set(Math.cos(ang) * tier.r, tier.y, Math.sin(ang) * tier.r);
        skull.rotation.y = Math.atan2(Math.cos(ang), Math.sin(ang)) + (Math.random() - 0.5) * 0.45;
        skull.rotation.x = -0.18 + (Math.random() - 0.5) * 0.25;
        shrine.add(skull);
      }
    });

    const mouthGroup = new THREE.Group();
    mouthGroup.position.y = 3.1;
    for (let f = 0; f < 4; f++) {
      const ang = (f * Math.PI) / 2;
      const mouth = buildMouthArch(boneMat, gumMat, darkMat, woodMat);
      mouth.position.set(Math.sin(ang) * 2.75, 0, Math.cos(ang) * 2.75);
      mouth.rotation.y = ang;
      mouthGroup.add(mouth);
    }
    shrine.add(mouthGroup);

    const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(1.65, 1), new THREE.MeshBasicMaterial({ color: 0xff003c }));
    coreOrb.position.set(0, 5.4, 0);
    shrine.add(coreOrb);

    const coreLight = new THREE.PointLight(0xff003c, 10.5, 68); coreLight.position.set(0, 5.8, 0); shrine.add(coreLight);
    const roof = buildHornedRoof(roofMat, woodMat, hornMat, boneMat, gumMat); roof.position.y = 8.4; shrine.add(roof);
    const rimLight = new THREE.PointLight(0xb5179e, 8.5, 60); rimLight.position.set(0, 17.5, 5.5); shrine.add(rimLight);
    const playerRimLight = new THREE.PointLight(0xff2a4b, 4.8, 20);
    playerRimLight.position.copy(originPos).add(new THREE.Vector3(0, 3.2, 0)).addScaledVector(forwardDir, 2.2);
    root.add(playerRimLight);

    // 6. VÓRTICE FINAL DE CORTES (aparece en el remate 15.5s-18s)
    const vortexGroup = new THREE.Group();
    vortexGroup.position.set(originPos.x, originPos.y + 0.5, originPos.z);
    vortexGroup.visible = false;
    for (let v = 0; v < 7; v++) {
      const vr = new THREE.Mesh(
        new THREE.TorusGeometry(4.5 + v * 2.2, 0.14, 6, 36),
        new THREE.MeshBasicMaterial({ color: v % 2 === 0 ? 0xff003c : 0xb5179e, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      vr.rotation.x = Math.PI / 2 + (Math.random() - 0.5) * 0.22;
      vr.position.y = v * 2.4;
      vortexGroup.add(vr);
    }
    root.add(vortexGroup);
    root.add(shrine);

    return {
      root, shrine, shrineTargetY: originPos.y, shrineStartY: originPos.y - 18.0,
      eclipseGroup, eclipseTargetY: originPos.y + 24,
      floatingDebris, vortexGroup, waterMesh, rippleRings, coreOrb, coreLight, rimLight
    };
  }

  // ==================== RELÁMPAGO MALDITO 3D CARMESÍ/VIOLETA ====================
  function spawnCursedLightning3D(targetPos, isViolet = false) {
    const g = new THREE.Group();
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const f = i / 14;
      const sway = Math.sin(f * Math.PI) * 3.0;
      pts.push(new THREE.Vector3(targetPos.x + (Math.random() - 0.5) * sway, 40 - 40 * f, targetPos.z + (Math.random() - 0.5) * sway));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const core = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.16, 5, false),
      new THREE.MeshBasicMaterial({ color: 0xfff0f5, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const glow = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.44, 6, false),
      new THREE.MeshBasicMaterial({ color: isViolet ? 0xb5179e : 0xff003c, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const light = new THREE.PointLight(isViolet ? 0xb5179e : 0xff003c, 12, 42);
    light.position.set(targetPos.x, 4, targetPos.z);
    g.add(glow, core, light);
    scene.add(g);
    cursedBolts3D.push({ group: g, light, life: 0.30, maxLife: 0.30 });
  }

  // ==================== RED / JAULA DE CORTES 3D ("TELARAÑA CLEAVE") ====================
  function spawnCleaveWeb3D(centerPos, radius = 22) {
    const g = new THREE.Group();
    const matRed = new THREE.LineBasicMaterial({ color: 0xff003c, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending });
    const matVio = new THREE.LineBasicMaterial({ color: 0xb5179e, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending });
    for (let i = 0; i < 24; i++) {
      const a1 = Math.random() * Math.PI * 2, a2 = a1 + 1.2 + Math.random() * 2.5;
      const p1 = new THREE.Vector3(centerPos.x + Math.cos(a1) * radius, centerPos.y + 0.4 + Math.random() * 12, centerPos.z + Math.sin(a1) * radius);
      const p2 = new THREE.Vector3(centerPos.x + Math.cos(a2) * radius, centerPos.y + 0.4 + Math.random() * 12, centerPos.z + Math.sin(a2) * radius);
      const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      g.add(new THREE.Line(geo, i % 2 === 0 ? matRed : matVio));
    }
    scene.add(g);
    cleaveWebs3D.push({ group: g, matRed, matVio, life: 0.55, maxLife: 0.55 });
  }

  function updateDomainFX(domainObj, dt, t, originPos) {
    if (domainObj) {
      domainObj.floatingDebris.forEach(d => {
        const u = d.userData;
        u.ang += dt * u.orbSpd;
        d.position.set(originPos.x + Math.cos(u.ang) * u.rad, u.baseY + Math.sin(t * 2.2 + u.phase) * 0.9, originPos.z + Math.sin(u.ang) * u.rad);
        d.rotation.x += dt * 0.8; d.rotation.y += dt * 0.6;
      });
      if (domainObj.vortexGroup && domainObj.vortexGroup.visible) {
        domainObj.vortexGroup.rotation.y += dt * 6.5;
        domainObj.vortexGroup.children.forEach((vr, idx) => { vr.rotation.z += dt * (idx % 2 ? 4 : -4); });
      }
    }

    for (let i = cursedBolts3D.length - 1; i >= 0; i--) {
      const b = cursedBolts3D[i];
      b.life -= dt;
      if (b.life <= 0) {
        scene.remove(b.group);
        b.group.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); });
        cursedBolts3D.splice(i, 1);
      } else {
        b.light.intensity = 12 * (b.life / b.maxLife);
      }
    }

    for (let i = cleaveWebs3D.length - 1; i >= 0; i--) {
      const w = cleaveWebs3D[i];
      w.life -= dt;
      if (w.life <= 0) {
        scene.remove(w.group);
        w.group.traverse(n => { if (n.geometry) n.geometry.dispose(); });
        w.matRed.dispose(); w.matVio.dispose();
        cleaveWebs3D.splice(i, 1);
      } else {
        const p = w.life / w.maxLife;
        w.matRed.opacity = p * 0.95;
        w.matVio.opacity = p * 0.90;
      }
    }
  }

  function cleanupDomainFX() {
    cursedBolts3D.forEach(b => {
      scene.remove(b.group);
      b.group.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); });
    });
    cursedBolts3D = [];
    cleaveWebs3D.forEach(w => {
      scene.remove(w.group);
      w.group.traverse(n => { if (n.geometry) n.geometry.dispose(); });
      w.matRed.dispose(); w.matVio.dispose();
    });
    cleaveWebs3D = [];
  }

  function captureAndBlackoutWorld() {
    const saved = { bg: scene.background ? scene.background.clone() : null, fog: scene.fog, lights: [] };
    scene.traverse(obj => {
      if (obj.isLight) {
        saved.lights.push({ light: obj, intensity: obj.intensity });
        obj.intensity = obj.isAmbientLight ? 0.12 : 0.04;
      }
    });
    scene.background = new THREE.Color(0x020004);
    scene.fog = new THREE.FogExp2(0x090008, 0.015);
    return saved;
  }

  function restoreWorld(saved) {
    if (!saved) return;
    scene.background = saved.bg;
    scene.fog = saved.fog;
    saved.lights.forEach(item => { if (item.light) item.light.intensity = item.intensity; });
  }

  return {
    createDomainSceneObjects,
    spawnCursedLightning3D,
    spawnCleaveWeb3D,
    updateDomainFX,
    cleanupDomainFX,
    captureAndBlackoutWorld,
    restoreWorld
  };
})();