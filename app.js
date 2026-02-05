const SHEET_ID = "1ZRcRJzpaYAVeLsuGF2UXaqgY-1FKkYO3rBEKlYNSYXw";
const GID = {
    raidResults: 1576594043,   // "레이드 결과"
    raidStats: 384934623,     // "레이드 통계"
    members: 461992075,       // "유니온 멤버"
    bossData: 1528502523,      // "dataBoss"
    nikkeData: 359735514,     // "dataNikke"
    dataIMG: 548925923,       // "dataIMG"
};


/* ===== Extracted inline scripts to app.js ===== */

// [함수] 유니온 멤버 성장 차트
function renderFullChart() {
    document.getElementById('chart-title').innerText = "유니온 멤버 레벨 변화량";
    document.getElementById('reset-btn').style.display = 'none';
    const chartData = new google.visualization.DataTable();
    chartData.addColumn('string', '차수');

    rawMembers.forEach(m => {
        chartData.addColumn('number', m.name);
        chartData.addColumn({ type: 'string', role: 'tooltip', p: { html: true } });
    });

    // 
    const dataCount = headerLabels.length - 2;

    for (let j = 0; j < dataCount; j++) {
        let row = [headerLabels[j + 2]];
        rawMembers.forEach(m => {
            const curr = m.levels[j] ? Number(m.levels[j].replace(/,/g, '')) : null;
            const prev = j > 0 ? (m.levels[j - 1] ? Number(m.levels[j - 1].replace(/,/g, '')) : null) : null;
            const diff = (curr && prev) ? (curr - prev) : 0;
            const diffText = diff > 0 ? `<span style="color:#ff4757;">(+${diff})</span>` : '';
            const tooltip = curr === null ? null : `
          <div class="google-visualization-tooltip">
            <div style="font-weight:bold; color:#007bff; margin-bottom:5px;">${m.name}</div>
            <div style="margin-bottom:3px;">Lv.${curr} ${diffText}</div>
            <div style="color:gray; font-size:11px;">${headerLabels[j + 2]}</div>
          </div>`;
            row.push(curr); row.push(tooltip);
        });
        chartData.addRow(row);
    }
    drawChart(chartData, true);
}

// [함수]
function showMemberDetailByName(name) {
    const m = rawMembers.find(r => r.name === name);
    if (!m) return;
    document.getElementById('chart-title').innerText = `${name} 레벨 변화량`;
    document.getElementById('reset-btn').style.display = 'block';

    const chartData = new google.visualization.DataTable();
    chartData.addColumn('string', '차수');
    chartData.addColumn('number', '레벨');
    chartData.addColumn({ type: 'string', role: 'tooltip', p: { html: true } });

    m.levels.forEach((lv, idx) => {
        const c = lv ? Number(lv.replace(/,/g, '')) : null;
        const p = idx > 0 ? (m.levels[idx - 1] ? Number(m.levels[idx - 1].replace(/,/g, '')) : null) : null;
        const d = (c && p) ? (c - p) : 0;
        const dt = d > 0 ? `<span style="color:#ff4757;">(+${d})</span>` : '';
        const tt = c === null ? null : `<div class="google-visualization-tooltip">
        <div style="font-weight:bold; color:#007bff; margin-bottom:5px;">${name}</div>
        <div>Lv.${c} ${dt}</div><div style="color:gray; font-size:11px;">${headerLabels[idx + 2]}</div></div>`;
        chartData.addRow([headerLabels[idx + 2], c, tt]);
    });

    drawChart(chartData, false);

    // 차트 영역으로 자동 스크롤 애니메이션
    const chartEl = document.getElementById('member_growth_chart');
    if (chartEl) {
        window.scrollTo({
            top: chartEl.getBoundingClientRect().top + window.pageYOffset - 100,
            behavior: 'smooth'
        });
    }
}

// [함수] 헤더 자동 생성
function renderHeader() {
    let h = `
      <th style="width: 30px;">No.</th>
      <th style="text-align:left; width: 120px;">닉네임</th>`;
    // headerLabels[2]부터 끝까지 순회하며 열 생성
    for (let i = 2; i < headerLabels.length; i++) {
        h += `<th>${headerLabels[i]}</th>`;
    }
    h += `
      <th style="width: 60px">상승량</th>`;
    document.getElementById('table-header').innerHTML = h;
}

// [함수] 
function setSort(t) {
    if (currentSort === t) isAsc = !isAsc;
    else { currentSort = t; isAsc = (t === 'name' || t === 'no'); }
    updateSortButtons(); filterAndRender();
}

// [함수] 정렬 버튼
function updateSortButtons() {
    const ns = { 'no': '가입순', 'name': '가나다순', 'level': '레벨순', 'growth': '성장순' };
    document.querySelectorAll('.btn-sort').forEach(b => {
        const type = b.id.replace('btn-sort-', '');
        b.classList.toggle('active', type === currentSort);

        if (type === currentSort) {
            let arrow = '';
            if (type === 'no' || type === 'name') {
                arrow = isAsc ? ' ▼' : ' ▲';
            } else {
                arrow = isAsc ? ' ▲' : ' ▼';
            }
            b.innerHTML = ns[type] + arrow;
        } else {
            b.innerHTML = ns[type];
        }
    });
}

// 필터링 및 렌더링 (X 버튼 대응 및 포커스 유지)
function filterAndRender() {
    const searchInput = document.getElementById('searchInput');
    // trim()을 추가하여 공백 검색 방지, X버튼 클릭 시 빈 문자열 처리
    const term = searchInput ? searchInput.value.toLowerCase().trim() : '';

    // 데이터 필터링
    displayMembers = rawMembers.filter(m => m.name.toLowerCase().includes(term));

    // 정렬 로직
    displayMembers.sort((a, b) => {
        let r = 0;
        if (currentSort === 'no') r = a.no - b.no;
        else if (currentSort === 'name') r = a.name.localeCompare(b.name);
        else if (currentSort === 'level') {
            const aLv = Number(a.levels[a.levels.length - 1].replace(/,/g, '')) || 0;
            const bLv = Number(b.levels[b.levels.length - 1].replace(/,/g, '')) || 0;
            r = aLv - bLv;
        }
        else if (currentSort === 'growth') r = a.growth - b.growth;
        return isAsc ? r : -r;
    });

    // 테이블 바디 생성
    let html = "";
    displayMembers.forEach(m => {
        let gt = m.growth === -999 ? 'New!' : `<span style="color:#ff4757; font-weight:bold;">${m.growth > 0 ? '▲' + m.growth : m.growth}</span>`;
        const lastIdx = m.levels.length - 1;

        let levelsHtml = m.levels.map((l, idx) => {
            const isLast = (idx === lastIdx);
            const style = isLast ? 'style="font-weight:bold; color:var(--text); font-size:1.05em;"' : '';
            return `<td ${style}>${l || '-'}</td>`;
        }).join('');

        html += `<tr onclick="showMemberDetailByName('${m.name}')">
                <td>${m.no}</td>
                <td class="name-col" style="text-align:left; padding-left:15px;">${m.name}</td>
                ${levelsHtml}
                <td>${gt}</td>
              </tr>`;
    });

    document.getElementById('member-body').innerHTML = html;
}

let currentRaidSort = 'dmg';
let currentDetailSort = 'dmg';
let isRaidAsc = false;
let isDetailAsc = false;
let hpDisplayMode = 'short';
let detailLogs = [];

/* [함수] 한 줄 1타 구조에 맞게 보스별 누적 딜량 합산 로직 변경 */
function getGlobalPhase(colIdx, raidTitle) {
    const getRowIdx = (label) => db.bossData.findIndex(row =>
        row[0] && row[0].toString().trim().replace(/\s+/g, '') === label.replace(/\s+/g, '')
    );

    let globalPhase = 1;

    // 1~4단계까지 체크
    for (let p = 1; p <= 4; p++) {
        let allBossCleared = true;

        for (let i = 1; i <= 5; i++) {
            // 1. 해당 보스의 현재 체크 중인 단계까지의 총 HP 합계 계산
            let phaseHp = 0;
            for (let step = 1; step <= p; step++) {
                const hpRow = getRowIdx(`${step}단계_보스${i}`);
                phaseHp += (hpRow !== -1) ? Number(db.bossData[hpRow][colIdx].replace(/,/g, '')) || 0 : 0;
            }

            // 2. 해당 보스의 이름 가져오기
            const nameRow = getRowIdx(`보스${i}`);
            const bossN = (nameRow !== -1) ? db.bossData[nameRow][colIdx] : null;

            // 3. raidStats 시트에서 이 보스에게 들어간 총 딜량 합산
            const totalDmg = db.raidStats.slice(1).reduce((acc, r) => {
                if (String(r[0]).trim() !== String(raidTitle).trim()) return acc;
                // C열(index 2)이 보스명이고, I열(index 8)이 딜량인 행을 모두 더함
                if (String(r[2]).trim() === String(bossN).trim()) {
                    acc += (Number(r[8].replace(/,/g, '')) || 0);
                }
                return acc;
            }, 0);

            // 누적 딜량이 단계 HP보다 작으면 아직 이 단계에 머물러 있는 것
            if (totalDmg < phaseHp) {
                allBossCleared = false;
                break;
            }
        }

        if (allBossCleared) {
            globalPhase = p + 1;
        } else {
            break;
        }
    }
    return globalPhase;
}

/* [함수] 보스 HP 표기 방식 토글 (억 단위 / 상세 숫자) */
function toggleHpDisplay() {
    hpDisplayMode = (hpDisplayMode === 'short') ? 'full' : 'short';
    refreshRaidView();
}

/* [함수] 메인 레이드 테이블 정렬 기준 설정 */
function setRaidSort(t) {
    if (currentRaidSort === t) {
        isRaidAsc = !isRaidAsc;
    } else {
        currentRaidSort = t;
        isRaidAsc = (t === 'name');
    }
    refreshRaidView();
}

/* [함수] 레이드 메인 화면 전체 갱신 (보스 카드 + 멤버 랭킹) */
function refreshRaidView() {
    if (!db.bossData || !db.raidStats || selectedRaidIdx === null) return;

    // --- (1) 기본 설정 및 단계 판정 ---
    const colIdx = selectedRaidIdx;
    const raidTitle = db.bossData[0][colIdx];
    const searchTerm = document.getElementById('raidSearchInput').value.toLowerCase();
    const getRowIdx = (label) => db.bossData.findIndex(row =>
        row[0] && row[0].toString().trim().replace(/\s+/g, '') === label.replace(/\s+/g, '')
    );
    let globalPhase = getGlobalPhase(colIdx, raidTitle);

    // 레이드 결과
    const summaryData = db.raidResults ? db.raidResults.find(r => String(r[0]).trim() === String(raidTitle).trim()) : null;

    let summaryHtml = '';
    if (summaryData && summaryData[1]) {
        const rankStr = String(summaryData[1]).trim();
        let tierName = "";

        // --- 티어 판정 로직 ---
        if (rankStr.includes('%')) {
            // 백분위일 경우 (안 될 경우 시트에서 서식이 일반 텍스트인지 확인)
            const percent = parseFloat(rankStr.replace('%', ''));
            if (percent <= 12) tierName = "플래티넘";
            else if (percent <= 37) tierName = "골드";
            else if (percent <= 67) tierName = "실버";
            else tierName = "브론즈";
        } else {
            // 절대 순위인 경우 (100위 이내)
            const rankNum = parseInt(rankStr);
            if (rankNum <= 10) tierName = "챌린저";
            else if (rankNum <= 100) tierName = "다이아";
            else tierName = "플래티넘"; // 100 초과지만 %가 없는 경우 예외 처리
        }

        // --- 티어 이미지 찾기 (dataIMG 시트 D열에서 티어명 찾고 E열 링크 가져오기) ---
        // dataIMG 구조: [보스명, 보스이미지, 분류, 티어명(D), 티어이미지(E)]
        const tierRow = db.dataIMG ? db.dataIMG.find(r => String(r[3]).trim() === tierName) : null;
        const tierImgUrl = tierRow ? tierRow[4] : "";

        summaryHtml = `
        <div class="card" style="grid-column: 1 / -1; margin-bottom: 15px; padding: 0; overflow: hidden; border-left: 6px solid var(--accent); display: flex; align-items: stretch; background: var(--card); border-radius: 12px; box-shadow: var(--shadow);">
          
          <div style="background: rgba(var(--accent-rgb), 0.08); padding: 25px 20px; display: flex; flex-direction: column; justify-content: center; align-items: center; min-width: 200px; border-right: 1px dashed var(--border);">
            <div style="font-size: 15px; color: #888; margin-bottom: 8px; font-weight: bold;">최종 순위</div>
            
            <div style="display: flex; align-items: center; gap: 12px;">
              ${tierImgUrl ? `<img src="${tierImgUrl}" style="width: 45px; height: 45px; object-fit: contain;">` : ''}
              
              <div style="font-size: 34px; font-weight: 900; color: var(--accent); text-shadow: 1px 1px 0px rgba(0,0,0,0.1);">
                ${rankStr}${rankStr.includes('%') ? '' : '위'}
              </div>
            </div>
            <div style="font-size: 14px; margin-top: 5px; color: var(--accent); font-weight: bold; opacity: 0.8;">${tierName} GRADE</div>
          </div>

          <div style="padding: 25px; flex: 1; display: flex; flex-direction: column; justify-content: center;">
            <div style="font-size: 16px; font-weight: 800; color: var(--accent); margin-bottom: 10px; letter-spacing: 1.5px; text-transform: uppercase;">유니온장 한줄 평</div>
            <div style="font-size: 20px; line-height: 1.7; color: var(--text); font-style: italic; word-break: keep-all;">
              ${summaryData[2] || "기록된 코멘트가 없습니다."}
            </div>
          </div>
        </div>`;
    }

    // --- (2) 상단 보스 카드 렌더링 ---
    const bContainer = document.getElementById('boss-container');
    bContainer.innerHTML = `
      ${summaryHtml}
      <div style="grid-column: 1 / -1; text-align: right;">
        <button onclick="toggleHpDisplay()" style="padding: 5px 10px; font-size: 11px; cursor: pointer; border-radius: 4px; border: 1px solid var(--border); background: var(--card); color: var(--text);">
          ⇄ 단위: ${hpDisplayMode === 'short' ? '억' : '상세'}
        </button>
      </div>`;

    let raidBossAttrs = {};
    for (let i = 1; i <= 5; i++) {
        const nameRow = getRowIdx(`보스${i}`);
        const attrRow = getRowIdx(`속성${i}`);
        const n = (nameRow !== -1) ? db.bossData[nameRow][colIdx] : null;
        const a = (attrRow !== -1) ? db.bossData[attrRow][colIdx] : "";
        if (!n) continue;

        const c = colors[a] || "#666";
        raidBossAttrs[n] = a;

        const totalDamage = db.raidStats.filter(r => r).slice(1).reduce((acc, r) => {
            if (String(r[0]).trim() !== String(raidTitle).trim()) return acc;
            if (String(r[2]).trim() === String(n).trim()) acc += (Number(r[8].replace(/,/g, '')) || 0);
            return acc;
        }, 0);

        let cumulativeHpToPrev = 0;
        for (let p = 1; p < globalPhase; p++) {
            const row = getRowIdx(`${p}단계_보스${i}`);
            cumulativeHpToPrev += (row !== -1) ? Number(db.bossData[row][colIdx].replace(/,/g, '')) || 0 : 0;
        }

        const currentPhaseRow = getRowIdx(`${globalPhase}단계_보스${i}`);
        const maxHp = (currentPhaseRow !== -1) ? Number(db.bossData[currentPhaseRow][colIdx].replace(/,/g, '')) || 0 : 0;
        let displayHp = Math.max(0, maxHp - (totalDamage - cumulativeHpToPrev));
        const hpPercent = Math.max(0, ((displayHp / maxHp) * 100).toFixed(1));
        const formatHP = (val) => (hpDisplayMode === 'short') ? (val / 100000000).toFixed(1) + "억" : val.toLocaleString();

        bContainer.innerHTML += `
        <div class="boss-card" style="border-top-color:${c}; padding:0; overflow:hidden; min-height: 220px;" onclick="openRaidDetail('${n}','${a}',${colIdx})">
          <div style="width:100%; height:150px; background:#222; overflow:hidden; position:relative;">
            ${(() => {
                const imgRow = db.dataIMG ? db.dataIMG.find(row => String(row[0]).trim() === String(n).trim()) : null;
                return imgRow && imgRow[1] ? `<img src="${imgRow[1]}" style="width:100%; height:100%; object-fit:cover;">` : `<div style="height:100%; color:#555; display:flex; align-items:center; justify-content:center;">No Image</div>`;
            })()}
            <div style="position:absolute; top:10px; left:10px; background:rgba(0,0,0,0.7); color:#fff; padding:3px 10px; border-radius:6px; font-size:12px; font-weight:bold;">${globalPhase}단계</div>
          </div>
          <div style="padding:15px; text-align:center;">
            <b style="font-size:18px;">${n}</b><br>
            <small style="color:${c}; font-weight:bold;">${a}</small>
            <div style="margin-top:12px; background:#eee; height:10px; border-radius:5px; overflow:hidden;">
              <div style="background:${c}; width:${hpPercent}%; height:100%;"></div>
            </div>
            <div style="font-size:12px; margin-top:8px;">
              <span style="font-weight:bold; font-size:14px;">${hpPercent}%</span><br>
              <span style="color:#777;">${formatHP(displayHp)} / ${formatHP(maxHp)}</span>
            </div>
          </div>
        </div>`;
    }

    // --- (3) 멤버별 데이터 그룹화 (한 줄 1타 대응 합산) ---
    const memberMap = {};
    let lastKnownName = "";

    db.raidStats.slice(1).forEach(r => {
        // 해당 회차 데이터가 아니면 패스
        if (String(r[0]).trim() !== String(raidTitle).trim()) return;

        // 닉네임 병합 셀 대응
        if (r[1] && r[1].toString().trim() !== "") lastKnownName = r[1].toString().trim();
        const name = lastKnownName;
        if (!name) return;

        // 멤버 객체 초기 생성
        if (!memberMap[name]) {
            const memberInfo = db.members.find(m => String(m[1]).trim() === name);
            const rawLv = memberInfo ? (Number(memberInfo[colIdx + 1].replace(/,/g, '')) || 0) : 0;
            memberMap[name] = {
                name: name,
                level: rawLv === 0 ? '<span style="color:#999;">탈퇴한 멤버</span>' : rawLv,
                rawLevel: rawLv,
                count: 0, lastHit: 0, sumDmg: 0, hits: []
            };
        }

        // 데이터 누적 (C:보스명, I:딜량, J:막타여부)
        const dmg = Number(r[8].replace(/,/g, '')) || 0;
        memberMap[name].sumDmg += dmg;
        memberMap[name].count += 1;
        if (String(r[9]).trim() === "O") memberMap[name].lastHit += 1;

        // 최근 3타 정보 (보스명 r[2], 딜량 dmg) 저장
        if (memberMap[name].hits.length < 3) {
            memberMap[name].hits.push({ b: r[2], d: dmg });
        }
    });

    let raidLogs = Object.values(memberMap);
    const totalUnionDmg = raidLogs.reduce((acc, r) => acc + r.sumDmg, 0);

    // --- (4) 필터링, 정렬 및 결과 출력 ---
    if (searchTerm) raidLogs = raidLogs.filter(l => l.name.toLowerCase().includes(searchTerm));

    // 1차 정렬: 순위 계산용 (무조건 딜량 내림차순)
    raidLogs.sort((a, b) => b.sumDmg - a.sumDmg);
    raidLogs.forEach((l, idx) => l.rank = idx + 1);

    // 2차 정렬: 사용자 선택 기준 적용
    raidLogs.sort((a, b) => {
        let r = 0;
        if (currentRaidSort === 'name') r = a.name.localeCompare(b.name);
        else if (currentRaidSort === 'dmg') r = a.sumDmg - b.sumDmg;
        else if (currentRaidSort === 'level') r = a.rawLevel - b.rawLevel;
        else if (currentRaidSort === 'lastHit') r = a.lastHit - b.lastHit;
        return isRaidAsc ? r : -r;
    });

    // HTML 렌더링
    const tbody = document.getElementById('raid-ranking-body');
    if (!tbody) return;

    tbody.innerHTML = raidLogs.map((r) => {
        // 타격 상세 3칸 구성 (데이터가 없으면 빈칸 처리)
        const displayHits = [...r.hits];
        while (displayHits.length < 3) displayHits.push({ b: null, d: 0 });

        const hitsHtml = displayHits.map((h, i) => {
            if (!h.b) return `<div style="flex:1; color:#ccc; display:flex; align-items:center; justify-content:center; ${i < 2 ? 'border-right: 1px solid var(--border);' : ''}">-</div>`;
            const color = colors[raidBossAttrs[h.b]] || "var(--text)";
            return `<div style="flex:1; ${i < 2 ? 'border-right:1px solid var(--border);' : ''} display:flex; flex-direction:column; justify-content:center; align-items:center;">
                  <span style="color:${color}; font-size:11px; font-weight:bold;">${h.b}</span>
                  <span style="font-size:12px;">${(h.d / 100000000).toFixed(1)}억</span>
                </div>`;
        }).join('');

        return `<tr onclick="openMemberDetail('${r.name}', ${colIdx})" style="cursor: pointer;">
                <td>${r.rank}</td> 
                <td class="name-col">${r.name}</td>
                <td>${r.level}</td> 
                <td>${r.count}</td> 
                <td>${r.lastHit}</td>
                <td style="font-weight:bold;">${(r.sumDmg / 100000000).toFixed(2)}억</td>
                <td>-</td> 
                <td style="padding:0;"><div style="display:flex; height:45px;">${hitsHtml}</div></td>
              </tr>`;
    }).join('');

    // 화살표 UI 갱신
    updateRaidSortArrows();
} // refreshRaidView 끝

/* [함수] 메인 레이드 테이블의 정렬 화살표 및 버튼 상태 갱신 */
function updateRaidSortArrows() {
    const labels = {
        'dmg': '딜량순',
        'name': '가나다순',
        'level': '레벨순',
        'lastHit': '막타순'
    };

    document.querySelectorAll('.btn-sort').forEach(b => {
        if (!b.id.startsWith('raid-sort-')) return;
        const type = b.id.replace('raid-sort-', '');
        const baseText = labels[type] || '정렬';

        b.classList.toggle('active', type === currentRaidSort);
        if (type === currentRaidSort) {
            let arrow;
            if (type === 'name') {
                arrow = isRaidAsc ? ' ▼' : ' ▲';
            } else {
                arrow = isRaidAsc ? ' ▲' : ' ▼';
            }
            b.innerHTML = baseText + arrow;
        } else {
            b.innerHTML = baseText;
        }
    });
}

/* [함수] 보스 상세 보기 - 한 줄 1타 구조에 맞게 수정 */
function openRaidDetail(bossName, bossAttr, colIdx) {
    const raidTitle = db.bossData[0][colIdx];

    // 1. 해당 보스를 친 기록만 필터링 (C열: 보스명, I열: 딜량)
    detailLogs = db.raidStats.slice(1).filter(r => {
        return String(r[0]).trim() === String(raidTitle).trim() &&
            String(r[2]).trim() === String(bossName).trim();
    }).map(r => {
        // 닉네임 찾기 (병합 셀 대응)
        let name = r[1];
        if (!name || name.trim() === "") {
            const rowIdx = db.raidStats.indexOf(r);
            for (let k = rowIdx; k >= 1; k--) {
                if (db.raidStats[k][1]) { name = db.raidStats[k][1]; break; }
            }
        }

        // 멤버 레벨 가져오기
        const memberInfo = db.members.find(m => String(m[1]).trim() === String(name).trim());
        const level = memberInfo ? (Number(memberInfo[colIdx + 1].replace(/,/g, '')) || 0) : 0;

        return {
            name: name,
            level: level === 0 ? "탈퇴한 멤버" : level,
            // D~H열(3~7번 인덱스)에서 니케 이름들 가져와서 쉼표로 합침 (기존 refreshDetailTable 호환용)
            units: [r[3], r[4], r[5], r[6], r[7]].filter(n => n).join(','),
            dmg: Number(r[8].replace(/,/g, '')) || 0,
            isLast: String(r[9]).trim() === "O"
        };
    });

    // 상세 페이지를 열 때마다 컨트롤 영역과 검색어를 초기화
    const sortArea = document.getElementById('detail-sort-area');
    if (sortArea) sortArea.remove(); // 기존 영역 제거 (다시 그리기 위해)

    const wrapper = document.querySelector('#raid-detail-content .table-wrapper');
    if (wrapper) wrapper.innerHTML = '';

    // 2. 랭킹 부여 (딜량 내림차순)
    detailLogs.sort((a, b) => b.dmg - a.dmg);
    detailLogs.forEach((l, idx) => l.rank = idx + 1);

    // 3. 지휘관님 코드에 있는 렌더링 함수들 호출
    renderDetailSummary(bossName, bossAttr, colIdx, raidTitle);
    refreshDetailTable();

    // 4. 화면 전환
    document.getElementById('raid-main-content').style.display = 'none';
    document.getElementById('raid-detail-content').style.display = 'block';
    window.scrollTo(0, 0);
}

/* [함수] 보스 상세 페이지 상단 요약 영역 (HP바, 인기 니케, 산점도 차트) 렌더링 */
function renderDetailSummary(bossName, attr, colIdx, raidTitle) {
    const getRowIdx = (label) => db.bossData.findIndex(row => row[0] && row[0].toString().trim().replace(/\s+/g, '') === label.replace(/\s+/g, ''));

    // 1. 해당 보스가 몇 번째 보스인지 번호(bossNum) 찾기
    let bossNum = 1;
    for (let i = 1; i <= 5; i++) {
        const nameRow = getRowIdx(`보스${i}`);
        if (nameRow !== -1 && db.bossData[nameRow][colIdx] === bossName) { bossNum = i; break; }
    }

    // 2. 현재 단계 및 HP 실시간 계산
    let gPhase = getGlobalPhase(colIdx, raidTitle);
    const totalDmgAllPhases = db.raidStats.slice(1).reduce((acc, r) => {
        if (String(r[0]).trim() !== String(raidTitle).trim()) return acc;
        if (String(r[2]).trim() === String(bossName).trim()) acc += (Number(r[8].replace(/,/g, '')) || 0);
        return acc;
    }, 0);

    let cumulativeHpToPrev = 0;
    for (let p = 1; p < gPhase; p++) {
        const row = getRowIdx(`${p}단계_보스${bossNum}`);
        cumulativeHpToPrev += (row !== -1) ? Number(db.bossData[row][colIdx].replace(/,/g, '')) || 0 : 0;
    }

    const currentPhaseRow = getRowIdx(`${gPhase}단계_보스${bossNum}`);
    const maxHp = (currentPhaseRow !== -1) ? Number(db.bossData[currentPhaseRow][colIdx].replace(/,/g, '')) || 0 : 0;
    const dmgInCurrentPhase = Math.max(0, totalDmgAllPhases - cumulativeHpToPrev);
    const displayHp = Math.max(0, maxHp - dmgInCurrentPhase);
    const hpPercent = maxHp > 0 ? ((displayHp / maxHp) * 100).toFixed(1) : 0;
    const formatHP = (val) => (val / 100000000).toFixed(1) + "억";

    // 3. 기용 니케 TOP 5 집계
    const unitUsage = {};
    detailLogs.forEach(l => {
        l.units.split(',').forEach(u => {
            const name = u.trim(); if (!name) return;
            const nikke = db.nikkeData.find(n => n[2] == name || n[3] == name || n[4] == name);
            const fullName = nikke ? nikke[2] : name;
            unitUsage[fullName] = (unitUsage[fullName] || 0) + 1;
        });
    });
    const sortedUnits = Object.entries(unitUsage).sort((a, b) => b[1] - a[1]).slice(0, 5);

    // 4. 산점도 차트(Scatter Chart)용 데이터 생성
    const scatterData = new google.visualization.DataTable();
    scatterData.addColumn('number', 'Level');
    scatterData.addColumn('number', 'Damage');
    scatterData.addColumn({ type: 'string', role: 'tooltip', p: { html: true } });
    scatterData.addColumn({ type: 'string', role: 'style' });

    detailLogs.forEach(l => {
        const lv = Number(l.level.replace(/,/g, ''));
        if (!isNaN(lv) && lv > 0) {
            const dmgVal = Number(l.dmg.replace(/,/g, ''));

            const isKill = l.isLast === true;

            const pointStyle = isKill
                ? 'point { size: 5; fill-color: #ff4d4d; }'
                : null;

            const tooltip = `
          <div style="padding:10px;">
            <b style="color:${isKill ? '#ff4d4d' : 'var(--accent)'}">${l.name}</b> 
            ${isKill ? '<b>(막타)</b>' : ''}<br>
            레벨: ${lv}<br>
            딜량: ${dmgVal.toLocaleString()}
          </div>`;

            scatterData.addRow([lv, dmgVal, tooltip, pointStyle]);
        }
    });

    // 5. 보스 이미지 및 HTML 레이아웃 구성
    const bossImgRow = db.dataIMG ? db.dataIMG.find(row => String(row[0]).trim() === String(bossName).trim()) : null;
    const bossImgUrl = bossImgRow ? bossImgRow[1] : '';

    const summaryHtml = `
      <div style="display:grid; grid-template-columns: 0.8fr 1.2fr; gap:20px; margin-bottom:25px;">
        <div class="card" style="padding:0; border-top: 8px solid ${colors[attr]}; overflow:hidden; display:flex; flex-direction:column;">
          <div style="width:100%; height:400px; background:#222; position:relative; overflow:hidden;">
            ${bossImgUrl
            ? `<img src="${bossImgUrl}" style="width:100%; height:100%; object-fit:cover; filter: brightness(0.9);">`
            : `<div style="display:flex; align-items:center; justify-content:center; height:100%; color:#888;">No Image</div>`
        }
            <div style="position:absolute; top:15px; right:15px; background:var(--accent); color:white; padding:5px 15px; border-radius:20px; font-size:14px; font-weight:bold; box-shadow: 0 4px 8px rgba(0,0,0,0.3);">
              ${gPhase}단계
            </div>
          </div>

          <div style="padding:10px; text-align:center; background:linear-gradient(to bottom, rgba(0,0,0,0.02), transparent);">
            <div style="font-size:15px; color:#888; margin-bottom:5px;">${raidTitle}</div>
            <b style="font-size:36px; letter-spacing:-1px; line-height:1.1;">${bossName}</b>
          </div>

          <div style="padding:20px; border-top: 1px solid var(--border);">
            <div style="background:#eee; height:16px; border-radius:8px; overflow:hidden; box-shadow:inset 0 1px 3px rgba(0,0,0,0.1);">
              <div style="background:${colors[attr]}; width:${hpPercent}%; height:100%; transition: width 0.5s;"></div>
            </div>
            
            <div style="display:flex; flex-direction:column; align-items:center; margin-top:15px; gap:8px;">
                <div style="font-size:24px; font-weight:800; color:var(--text); letter-spacing:-0.5px;">
                  ${formatHP(displayHp)} <span style="font-size:16px; color:#999; font-weight:normal;">/ ${formatHP(maxHp)}</span>
                </div>

                <div style="font-size:18px; font-weight:bold; color:var(--accent);">
                  남은 체력 ${hpPercent}%
                </div>

                <div style="margin-top:5px; background:var(--card); padding:6px 16px; border-radius:8px; border:1px solid var(--border); box-shadow: 0 1px 2px rgba(0,0,0,0.1);">
                  <span style="font-size:14px; color:var(--text); opacity: 0.7;">총 타수</span>
                  <b style="font-size:18px; color:var(--text); margin-left:8px;">${detailLogs.length}타</b>
                </div>
            </div>
          </div>
        </div>
        
        <div class="card" style="padding:25px; display:flex; flex-direction:column;">
          <div style="font-size:15px; color:#888; margin-bottom:20px;">가장 많이 출전한 니케 (TOP 5)</div>
          <div style="display:flex; justify-content:space-between; gap:12px; padding-bottom:10px;"> 
            ${sortedUnits.map(([name, count]) => {
            const nikke = db.nikkeData.find(n => n[2] == name);
            return `
                <div style="text-align:center; width:18%;">
                  <div style="width:100%; aspect-ratio:1/1; overflow:hidden; border-radius:10px; border:2px solid var(--border); box-shadow:0 2px 5px rgba(0,0,0,0.05);">
                    <img src="${nikke ? nikke[1] : ''}" style="width:100%; height:100%; object-fit:cover; display:block;">
                  </div>
                  <div style="font-size:13px; margin-top:10px; font-weight:bold; word-break:keep-all; min-height: 32px; display: flex; align-items: center; justify-content: center; padding: 0 2px;">
                    ${name}
                  </div>
                  <div style="font-size:14px; color:var(--accent); font-weight:bold; margin-top:4px;">
                    ${((count / detailLogs.length) * 100).toFixed(1)}%
                  </div>
                </div>`;
        }).join('')}
          </div>

          <div style="margin-top:auto; padding-top:10px; border-top:1px solid var(--border); width:100%;">
            <div style="font-size:15px; color:#888;">레벨별 딜량 분포</div>
            
            <div id="boss_scatter_chart" style="width:100%; height:350px;"></div>
          </div>
        </div>
      </div>`;

    // 화면 반영 로직
    const container = document.getElementById('raid-detail-content');
    let summaryDiv = document.getElementById('detail-summary-area') || document.createElement('div');
    summaryDiv.id = 'detail-summary-area';
    if (!document.getElementById('detail-summary-area')) container.querySelector('.table-wrapper').before(summaryDiv);
    summaryDiv.innerHTML = summaryHtml;

    // 차트 렌더링 타이밍 보정
    setTimeout(() => {
        drawScatterChart(scatterData);
    }, 150);
}

/* [함수] 보스 상세 테이블의 정렬 기준 설정 */
function setDetailSort(t) {
    if (currentDetailSort === t) {
        isDetailAsc = !isDetailAsc;
    } else {
        currentDetailSort = t;
        isDetailAsc = (t === 'name');
    }
    refreshDetailTable();
}

/* [함수] 보스 상세 페이지 하단 테이블 갱신 */
function refreshDetailTable() {
    // 1. 검색어 및 필터링 로직
    const searchInput = document.getElementById('detailSearchInput');
    const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : '';

    let filteredLogs = detailLogs.filter(l =>
        l.name.toLowerCase().includes(searchTerm)
    );

    // 2. 정렬 로직
    filteredLogs.sort((a, b) => {
        let r = 0;
        if (currentDetailSort === 'dmg') {
            r = a.dmg - b.dmg;
        } else if (currentDetailSort === 'level') {
            const lvA = (a.level === "탈퇴한 멤버") ? 0 : Number(a.level.replace(/,/g, ''));
            const lvB = (b.level === "탈퇴한 멤버") ? 0 : Number(b.level.replace(/,/g, ''));
            r = lvA - lvB;
        } else if (currentDetailSort === 'name') {
            r = a.name.localeCompare(b.name);
        }
        return isDetailAsc ? r : -r;
    });

    // 3. 상단 컨트롤 영역(정렬버튼+검색창)은 없으면 딱 한 번만 생성 - 이거 나도 잘 모르겠음
    const detailContent = document.getElementById('raid-detail-content');
    const wrapper = detailContent.querySelector('.table-wrapper');
    let sortArea = document.getElementById('detail-sort-area');

    if (!sortArea) {
        sortArea = document.createElement('div');
        sortArea.id = 'detail-sort-area';
        // 메인 페이지와 동일한 좌측 버튼 / 우측 검색창 레이아웃
        sortArea.innerHTML = `
        <div class="detail-controls" style="display:flex; justify-content: space-between; align-items:center; margin-bottom:15px; flex-wrap:wrap; gap:10px;">
          <div id="detail-button-group" style="display:flex; gap:8px;"></div>
          <input type="search" id="detailSearchInput" placeholder="닉네임 검색" 
                oninput="refreshDetailTable()"
                style="padding:8px 12px; border-radius:8px; border:1px solid var(--border); width:200px; background:var(--card); color:var(--text);">
        </div>`;
        wrapper.parentNode.insertBefore(sortArea, wrapper);
    }

    // 4. 정렬 버튼 상태만 업데이트
    const buttonGroup = document.getElementById('detail-button-group');
    buttonGroup.innerHTML = `
      <button class="btn-sort ${currentDetailSort === 'dmg' ? 'active' : ''}" onclick="setDetailSort('dmg')" style="font-size: 13px; padding: 8px 14px;">
        딜량순 ${currentDetailSort === 'dmg' ? (isDetailAsc ? '▲' : '▼') : ''}
      </button>
      <button class="btn-sort ${currentDetailSort === 'name' ? 'active' : ''}" onclick="setDetailSort('name')" style="font-size: 13px; padding: 8px 14px;">
        가나다 ${currentDetailSort === 'name' ? (isDetailAsc ? '▼' : '▲') : ''}
      </button>
      <button class="btn-sort ${currentDetailSort === 'level' ? 'active' : ''}" onclick="setDetailSort('level')" style="font-size: 13px; padding: 8px 14px;">
        레벨순 ${currentDetailSort === 'level' ? (isDetailAsc ? '▲' : '▼') : ''}
      </button>`;

    // 5. 표의 내용(tbody)만 갱신하여 입력창에 영향 안 주게 처리
    // 만약 wrapper에 table 자체가 없다면 초기 생성
    if (!wrapper.querySelector('table')) {
        wrapper.innerHTML = `
        <table class="detail-table" style="width:100%; border-collapse:collapse; font-size:15px;">
          <thead>
            <tr style="background:var(--card); border-bottom:2px solid var(--border);">
              <th style="width:60px; padding:12px;">순위</th>
              <th style="width:140px; text-align:left; padding:12px;">닉네임</th>
              <th style="width:80px;">레벨</th>
              <th style="width:160px;">딜량</th>
              <th>조합</th>
            </tr>
          </thead>
          <tbody id="detail-table-body"></tbody>
        </table>`;
    }

    // 코드 진짜 개같네
    const tbody = document.getElementById('detail-table-body');
    tbody.innerHTML = filteredLogs.length > 0 ? filteredLogs.map(l => {
        let deckHtml = '<div style="display:flex; gap:6px; justify-content:center; flex-wrap:wrap;">';
        l.units.split(',').forEach(u => {
            const nikke = db.nikkeData.find(n => n[2] == u.trim() || n[3] == u.trim() || n[4] == u.trim());
            if (nikke) {
                deckHtml += `<div style="width:42px; height:42px; border-radius:6px; overflow:hidden; border:1.5px solid var(--border);">
                          <img src="${nikke[1]}" style="width:100%; height:100%; object-fit:cover; display:block;">
                        </div>`;
            }
        });
        deckHtml += '</div>';

        return `<tr style="border-bottom:1px solid var(--border);">
        <td style="font-weight:bold; color:var(--accent); font-size:18px; text-align:center;">${l.rank}</td>
        <td class="name-col" style="text-align:left; padding:12px; font-weight:500;">${l.name}</td>
        <td style="text-align:center; color:${l.level === '탈퇴한 멤버' ? '#999' : 'inherit'};">${l.level}</td>
        <td style="text-align: left; padding-left: 20px;">
          ${l.dmg.toLocaleString()}
          ${l.isLast ? `<span class="kill-badge">막타</span>` : ''}
        </td>
        <td style="padding:8px;">${deckHtml}</td>
      </tr>`;
    }).join('') : `<tr><td colspan="5" style="padding:50px; text-align:center; color:#999;">검색 결과가 없습니다.</td></tr>`;
}

/* [함수] 시트별 데이터를 매칭하여 상세 페이지용 객체 배열 생성 */
function getProcessedSquads(raidTitle, colIdx) {
    let lastKnownName = "";

    return db.squadData.slice(1).map(r => {
        if (r[1] && r[1].toString().trim() !== "") lastKnownName = r[1];
        const userName = lastKnownName;
        const bossName = r[2];

        const units = [r[3], r[4], r[5], r[6], r[7]].filter(u => u && u !== "").join(',');

        const memberInfo = db.members.find(m => String(m[1]).trim() === String(userName).trim());
        let level = memberInfo ? (memberInfo[colIdx + 1] || 0) : 0;

        const displayLevel = (level === 0) ? "탈퇴한 멤버" : level;

        const statRow = db.raidStats.find(row =>
            String(row[0]).trim() === String(raidTitle).trim() &&
            String(row[1]).trim() === String(userName).trim() &&
            String(row[2]).trim() === String(bossName).trim()
        );

        let matchedDmg = statRow ? (Number(statRow[8].replace(/,/g, '')) || 0) : 0;

        return {
            raid: String(r[0]).trim(),
            name: userName,
            boss: bossName,
            dmg: matchedDmg,
            level: displayLevel,
            units: units
        };
    }).filter(s => s.raid === String(raidTitle).trim() && s.boss !== "");
}

/* [함수] 보스 상세 페이지 내 레벨 - 딜량 산점도 차트 생성 */
function drawScatterChart(scatterData) {
    const isDark = document.body.getAttribute('data-theme') === 'dark';
    const chartContainer = document.getElementById('boss_scatter_chart');
    if (!chartContainer) return;

    const options = {
        backgroundColor: 'transparent',
        width: '100%',
        height: 350,

        legend: { position: 'none' },

        hAxis: {
            title: '레벨',
            textStyle: { color: isDark ? '#888' : '#666' }
        },

        vAxis: {
            title: '딜량',
            format: 'short', // 1,000,000,000 -> 1B 로 표기
            textStyle: { color: isDark ? '#888' : '#666' }
        },

        chartArea: {
            left: 100,
            right: 30,
            top: 20,
            bottom: 50,
            width: '90%',
            height: '90%'
        },

        pointSize: 8,
        opacity: 0.7,
        colors: [isDark ? '#5c9ce6' : '#007bff'],
        tooltip: { isHtml: true, trigger: 'both' }
    };

    const chart = new google.visualization.ScatterChart(chartContainer);
    chart.draw(scatterData, options);
}

/* [함수] 상세 페이지를 닫고 메인 레이드 목록으로 돌아가기 */
function closeRaidDetail() {
    document.getElementById('raid-main-content').style.display = 'block';
    document.getElementById('raid-detail-content').style.display = 'none';
}

function getRowIdx(keyword) {
    if (!db.bossData) return -1;
    return db.bossData.findIndex(row => String(row[0]).trim() === String(keyword).trim());
}

/** [함수] 멤버 상세 보기 실행 */
function openMemberDetail(memberName, colIdx) {
    const raidTitle = db.bossData[0][colIdx];
    const memberRows = db.raidStats.slice(1).filter(r => {
        // 1. 닉네임 찾기 (병합 셀 대응)
        let currentName = r[1];
        if (!currentName || currentName.trim() === "") {
            const rowIdx = db.raidStats.indexOf(r);
            for (let k = rowIdx; k >= 1; k--) {
                if (db.raidStats[k][1]) { currentName = db.raidStats[k][1]; break; }
            }
        }

        // [핵심 수정] 회차와 닉네임이 맞더라도, 보스 이름(r[2])이 없으면 타격 안 한 것으로 간주
        const hasBossName = r[2] && String(r[2]).trim() !== "";

        return String(r[0]).trim() === String(raidTitle).trim() &&
            String(currentName).trim() === String(memberName).trim() &&
            hasBossName; // 보스 이름이 있는 데이터만 통과!
    });

    if (memberRows.length === 0) {
        alert("해당 회차의 타격 기록이 없습니다.");
        return;
    }

    // 1. 상단 정보 셋팅
    const memberInfo = db.members.find(m => String(m[1]).trim() === String(memberName).trim());
    const level = memberInfo ? (memberInfo[colIdx + 1] || "미기록") : "미기록";
    const totalDmg = memberRows.reduce((acc, r) => acc + (Number(r[8].replace(/,/g, '')) || 0), 0);

    document.getElementById('m-detail-name').innerText = memberName;
    document.getElementById('m-detail-level').innerText = `Lv.${level}`;

    const formattedTotal = (totalDmg / 100000000).toFixed(2);
    document.getElementById('m-detail-total-dmg').innerHTML = `총 <span style="font-size:24px; color:var(--accent);">${formattedTotal}</span>억`;

    // 2. 중단 3타 카드 렌더링
    renderStrikeCards(memberRows, colIdx);

    // 차트 때문에 뒤로 미뤘음
    document.getElementById('member-detail-overlay').style.display = 'block';
    setTimeout(() => {
        drawMemberHistoryChart(memberName);
    }, 100);
    window.scrollTo(0, 0);
}

/** [함수] 3타 로그 카드 생성 */
function renderStrikeCards(rows, colIdx) { // ← colIdx를 인자로 받도록 수정
    const container = document.getElementById('m-strike-container');
    container.innerHTML = '';

    rows.forEach(r => {
        const bossName = r[2];
        const dmg = Number(r[8].replace(/,/g, '')) || 0;
        const isLast = String(r[9]).trim() === "O";
        const units = [r[3], r[4], r[5], r[6], r[7]].filter(u => u);

        // 1. dataIMG에서 이미지와 급 분류 (이건 그대로 둠)
        const bossImgRow = db.dataIMG ? db.dataIMG.find(row => String(row[0]).trim() === String(bossName).trim()) : null;
        const tier = bossImgRow && bossImgRow[2] ? bossImgRow[2] + "급" : "";

        // 2. [교체 구간] 지휘관님 시트 구조에 맞춘 속성 추출 로직
        let attr = "";
        for (let i = 1; i <= 5; i++) {
            const bRowIdx = getRowIdx(`보스${i}`);
            // 선택한 회차(colIdx)의 열에서 보스 이름을 대조
            if (bRowIdx !== -1 && String(db.bossData[bRowIdx][colIdx]).trim() === String(bossName).trim()) {
                const aRowIdx = getRowIdx(`속성${i}`);
                attr = (aRowIdx !== -1) ? db.bossData[aRowIdx][colIdx] : "";
                break;
            }
        }
        const c = colors[attr] || "var(--text)";

        // 3. W자 덱 2분할 (1,3,5 / 2,4)
        let topRowHtml = '';
        let bottomRowHtml = '';
        units.forEach((u, idx) => {
            const nData = db.nikkeData.find(n => n[2] == u.trim() || n[3] == u.trim() || n[4] == u.trim());
            const imgUrl = nData ? nData[1] : '';
            const imgHtml = `<div class="nikke-icon-w"><img src="${imgUrl}" style="width:100%; height:100%; object-fit:cover;"></div>`;
            if (idx === 0 || idx === 2 || idx === 4) topRowHtml += imgHtml;
            else bottomRowHtml += imgHtml;
        });

        container.innerHTML += `
        <div class="strike-card" style="border-top: 4px solid ${c};">
          <img src="${bossImgRow ? bossImgRow[1] : ''}" class="strike-boss-img">
          
          <div class="strike-info" style="background-color: ${c}0D;"> 
            <div style="font-size:12px; color:#888; font-weight:bold;">${tier}</div>
            <div style="color:${c}; font-weight:bold; font-size:14px; margin-bottom:4px;">${attr}</div>
            <span class="boss-name-lg">${bossName}</span> 
            
            <div style="font-size:17px; color:var(--text); font-weight:bold; margin-top:8px;">
              ${dmg.toLocaleString()} ${isLast ? '<span class="kill-badge-l" style="margin-left:5px;">막타</span>' : ''}
            </div>
            
            <div style="font-size:14px; color:#777; margin-top:2px; font-weight:500;">
              (${(dmg / 100000000).toFixed(2)}억)
            </div>
          </div>
          
          <div class="strike-deck-w">
            <div class="deck-row">${topRowHtml}</div>
            <div class="deck-row">${bottomRowHtml}</div>
          </div>
        </div>`;
    });
}

/** [함수] 역대 누적 딜량 그래프 (0 제외) */
function drawMemberHistoryChart(name) {
    const labels = db.bossData[0].slice(1); // 회차 이름들
    const historyData = new google.visualization.DataTable();
    historyData.addColumn('string', '회차');
    historyData.addColumn('number', '딜량');

    labels.forEach((title, idx) => {
        // 해당 회차의 이 멤버 딜량 합산
        const sum = db.raidStats.slice(1).reduce((acc, r, rIdx) => {
            // 1. 현재 행의 닉네임 찾기 (병합된 빈 셀 대응)
            let currentName = r[1];
            if (!currentName || currentName.trim() === "") {
                // 위로 올라가며 실제 이름이 적힌 행을 찾음
                for (let k = rIdx; k >= 0; k--) {
                    const prevRow = db.raidStats[k + 1]; // slice(1)을 했으므로 index 보정
                    if (prevRow && prevRow[1]) {
                        currentName = prevRow[1];
                        break;
                    }
                }
            }

            // 2. 회차 타이틀과 닉네임이 모두 일치할 때만 합산
            if (String(r[0]).trim() === String(title).trim() &&
                String(currentName).trim() === String(name).trim()) {
                acc += (Number(r[8].replace(/,/g, '')) || 0);
            }
            return acc;
        }, 0);

        // 0인 경우 제외 (참여한 회차만 표시)
        if (sum > 0) {
            historyData.addRow([title, sum]);
        }
    });

    const isDark = document.body.classList.contains('dark-mode');
    const options = {
        curveType: 'function',
        backgroundColor: 'transparent',
        colors: ['#ff4b4b'],
        legend: { position: 'none' },
        hAxis: { textStyle: { color: isDark ? '#ccc' : '#666' } },
        vAxis: { gridlines: { color: 'transparent' }, textStyle: { color: isDark ? '#ccc' : '#666' }, format: 'short' },
        chartArea: { width: '90%', height: '80%' },
        pointSize: 5,
        selectionMode: 'single',
        tooltip: { trigger: 'both' },
    };

    const chart = new google.visualization.AreaChart(document.getElementById('m-history-chart'));
    chart.draw(historyData, options);
}

/** [함수] 닫기 */
function closeMemberDetail(e) {
    document.getElementById('member-detail-overlay').style.display = 'none';
}

google.charts.load('current', { 'packages': ['corechart', 'scatter'] });
// selectedRaidIdx 초기값을 null로 설정하여 init에서 자동 할당
let db = {}, rawMembers = [], displayMembers = [], headerLabels = [], currentSort = 'no', isAsc = true, selectedRaidIdx = null;
const colors = { "작열": "#e00400", "철갑": "#f7c864", "풍압": "#60cf58", "전격": "#d02dd9", "수냉": "#3376f0" };


function csvUrl_(gid) {
    return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${gid}`;
}

// 따옴표/콤마/개행 안전 CSV 파서
function parseCsv_(text) {
    const rows = [];
    let row = [], cell = "", inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        const n = text[i + 1];

        if (inQuotes) {
            if (c === '"' && n === '"') { cell += '"'; i++; }
            else if (c === '"') inQuotes = false;
            else cell += c;
        } else {
            if (c === '"') inQuotes = true;
            else if (c === ',') { row.push(cell); cell = ""; }
            else if (c === '\n') { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
            else cell += c;
        }
    }
    if (cell.length || row.length) { row.push(cell.replace(/\r$/, "")); rows.push(row); }
    return rows;
}

async function fetchSheet_(key) {
    const gid = GID[key];
    if (!gid) throw new Error(`GID가 설정되지 않았습니다: ${key}`);
    const res = await fetch(csvUrl_(gid), { cache: "no-store" });
    if (!res.ok) throw new Error(`${key} CSV fetch 실패: ${res.status}`);
    const csv = await res.text();
    return parseCsv_(csv);
}

async function fetchAllDb_() {
    // 여러 시트를 동시에 가져와서 기존 db 구조와 동일하게 맞춤
    const keys = ["raidResults", "raidStats", "members", "bossData", "nikkeData", "dataIMG"];
    const entries = await Promise.all(keys.map(async (k) => [k, await fetchSheet_(k)]));

    const out = {};
    for (const [k, v] of entries) out[k] = v;

    // 원본과 동일: members에서 이름(2열, index 1) 빈 행 제거 (헤더는 유지)
    if (out.members && out.members.length) {
        const header = out.members[0];
        const body = out.members.slice(1).filter(r => (r?.[1] ?? "") !== "");
        out.members = [header, ...body];
    }
    return out;
}


function findLatestRaidIdx_(bossHeaderRow) {
    // bossHeaderRow = db.bossData[0]
    // 0열은 '항목', 1열부터 회차
    for (let j = bossHeaderRow.length - 1; j >= 1; j--) {
        const title = (bossHeaderRow[j] ?? "").toString().trim();
        if (title) return j;
    }
    return 1; // 최소값 fallback
}


async function init() {
    try {
        // 로딩 상태 표시(있으면)
        const loadingEl = document.getElementById('loading-overlay') || document.getElementById('loading');
        if (loadingEl) loadingEl.style.display = 'flex';

        const res = await fetchAllDb_();
        db = res; // db.raidStats에 [회차, 닉네임, 보스, 니케1~5, 딜량, 막타] 할당(원본 구조 유지)
        headerLabels = res.members[0];

        // 최신 회차 자동 선택
        if (db.bossData && db.bossData[0]) {
            selectedRaidIdx = findLatestRaidIdx_(db.bossData[0]);
        }

        // 멤버 데이터 가공
        rawMembers = res.members.slice(1).map(m => {
            const levelsOnly = m.slice(2);
            const curr = Number(levelsOnly[levelsOnly.length - 1].replace(/,/g, '')) || 0;
            const prev = Number(levelsOnly[levelsOnly.length - 2].replace(/,/g, '')) || 0;

            return {
                no: Number(m[0]),
                name: m[1],
                levels: levelsOnly,
                growth: prev === 0 ? -999 : (curr - prev)
            };
        });

        displayMembers = [...rawMembers];

        setupRaidSelector();
        renderHeader();
        updateSortButtons();
        filterAndRender();
        switchTab('raid');

        if (loadingEl) loadingEl.style.display = 'none';
    } catch (err) {
        console.error(err);
        alert("데이터 로드 중 오류가 발생했습니다.\n\n" + (err?.message || err));
        const loadingEl = document.getElementById('loading-overlay') || document.getElementById('loading');
        if (loadingEl) loadingEl.style.display = 'none';
    }
}

function drawChart(dt, isF) {
    const isD = document.body.getAttribute('data-theme') === 'dark';
    const opt = {
        backgroundColor: 'transparent',
        legend: 'none',
        tooltip: { isHtml: true, trigger: 'both' },
        focusTarget: 'datum',
        hAxis: {
            textStyle: { color: isD ? '#888' : '#666' },
            gridlines: { color: 'transparent' }
        },
        vAxis: {
            viewWindowMode: 'maximized',
            baselineColor: 'transparent',
            textStyle: { color: isD ? '#888' : '#666' },
            gridlines: { color: isD ? '#333' : '#eee' }
        },
        chartArea: { width: '90%', height: '80%', top: 30, bottom: 50 },
        lineWidth: isF ? 1 : 4,
        pointsVisible: true,
        pointSize: isF ? 2 : 6,
        selectionMode: 'single',
    };
    new google.visualization.LineChart(document.getElementById('member_growth_chart')).draw(dt, opt);
}

//레이드 선택 버튼 생성
function setupRaidSelector() {
    const c = document.getElementById('raid-btn-group');
    if (!c || !db.bossData) return;
    c.innerHTML = '';

    // 종합 버튼
    let totalBtn = document.createElement('button');
    totalBtn.className = 'raid-num-btn' + (selectedRaidIdx === 'total' ? ' active' : '');
    totalBtn.innerText = '종합';
    totalBtn.onclick = function () {
        document.querySelectorAll('.raid-num-btn').forEach(x => x.classList.remove('active'));
        totalBtn.classList.add('active');
        selectedRaidIdx = 'total';

        document.getElementById('raid-specific-content').style.display = 'none';
        document.getElementById('raid-total-content').style.display = 'block';

        if (typeof renderRaidTotalView === 'function') renderRaidTotalView();
    };
    c.appendChild(totalBtn);

    // B열(인덱스 1)부터 시트 끝까지 역순으로 버튼 생성 -> 회차 거꾸로
    let numWrapper = document.createElement('div');
    numWrapper.className = 'raid-num-wrapper';

    const firstCol = 1; // B열
    const lastCol = findLatestRaidIdx_(db.bossData[0]);

    for (let j = lastCol; j >= firstCol; j--) {
        const raidTitle = db.bossData[0][j];
        if (!raidTitle) continue;

        let b = document.createElement('button');
        b.className = 'raid-num-btn' + (j === selectedRaidIdx ? ' active' : '');
        b.innerText = raidTitle;
        b.onclick = function () {
            document.querySelectorAll('.raid-num-btn').forEach(x => x.classList.remove('active'));
            b.classList.add('active');
            selectedRaidIdx = j;

            // 내부 구역 복구
            document.getElementById('raid-total-content').style.display = 'none';
            document.getElementById('raid-specific-content').style.display = 'block';

            refreshRaidView();
        };
        numWrapper.appendChild(b);
    }
    c.appendChild(numWrapper);
}

function switchTab(t) {
    if (typeof closeRaidDetail === 'function') closeRaidDetail();

    document.getElementById('section-raid').style.display = t === 'raid' ? 'block' : 'none';
    document.getElementById('section-growth').style.display = t === 'growth' ? 'block' : 'none';

    const totalContent = document.getElementById('raid-total-content');
    if (totalContent) totalContent.style.display = 'none';

    if (document.getElementById('btn-raid')) document.getElementById('btn-raid').classList.remove('active');
    if (document.getElementById('btn-growth')) document.getElementById('btn-growth').classList.remove('active');
    if (document.getElementById('btn-total')) document.getElementById('btn-total').classList.remove('active');

    if (t === 'raid') {
        document.getElementById('section-raid').style.display = 'block';
        document.getElementById('btn-raid').classList.add('active');

        // [추가] 탭 전환 시 현재 선택된 모드(일반/종합)에 맞춰 내부 화면 표시
        if (selectedRaidIdx === 'total') {
            document.getElementById('raid-specific-content').style.display = 'none';
            if (totalContent) totalContent.style.display = 'block';
        } else {
            document.getElementById('raid-specific-content').style.display = 'block';
            refreshRaidView();
        }
    }
    else if (t === 'growth') {
        document.getElementById('section-growth').style.display = 'block';
        document.getElementById('btn-growth').classList.add('active');
        renderFullChart();
    }
    else if (t === 'total') {
        document.getElementById('section-raid').style.display = 'block';
        if (totalContent) totalContent.style.display = 'block';
        document.getElementById('raid-specific-content').style.display = 'none';
        if (document.getElementById('btn-total')) document.getElementById('btn-total').classList.add('active');

        if (typeof renderRaidTotalView === 'function') renderRaidTotalView();
    }
}

function toggleTheme() {
    const b = document.body;
    const icon = document.getElementById('theme-icon');
    const isDark = b.getAttribute('data-theme') === 'dark';

    if (isDark) {
        // 라이트모드
        b.removeAttribute('data-theme');
        // 아이콘을 '해' 모양으로 교체
        if (icon) {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
        }
    } else {
        // 다크모드
        b.setAttribute('data-theme', 'dark');
        // 아이콘을 '달' 모양으로 교체
        if (icon) {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
        }
    }

    // 성장 차트 탭일 경우 차트 재렌더링
    if (document.getElementById('section-growth').style.display === 'block') {
        renderFullChart();
    }
}

window.onload = init;

let totalDmgChart = null; // 차트 객체 저장용
let totalDmgData = null;  // 차트 데이터 저장용
let allMemberNames = [];   // 전체 멤버 명단

// 렌더링
function renderRaidTotalView() {
    if (typeof google !== 'undefined' && google.visualization) {
        drawRankTimeline(); // 대시보드 생성
        drawTotalMemberDmgChart(); // 딜량 차트
    }
}

// 순위 타임라인
function drawRankTimeline() {
    const container = document.getElementById('rank-history-timeline');
    if (!container || !db.bossData || !db.raidResults) return;

    container.innerHTML = '';

    // bossData[0]은 ['항목', '1회', '2회'...] 형태
    const labels = db.bossData[0].slice(1);

    labels.forEach((raidTitle) => {
        // 1. 해당 회차의 순위 데이터를 raidResults에서 찾기
        const summaryData = db.raidResults.find(r => String(r[0]).trim() === String(raidTitle).trim());
        if (!summaryData || !summaryData[1]) return;

        const rankStr = String(summaryData[1]).trim();
        let tierName = "";

        // 2. 티어 판정
        if (rankStr.includes('%')) {
            const percent = parseFloat(rankStr.replace('%', ''));
            if (percent <= 12) tierName = "플래티넘";
            else if (percent <= 37) tierName = "골드";
            else if (percent <= 67) tierName = "실버";
            else tierName = "브론즈";
        } else {
            const rankNum = parseInt(rankStr);
            if (rankNum <= 10) tierName = "챌린저";
            else if (rankNum <= 100) tierName = "다이아";
            else tierName = "플래티넘";
        }

        // 3. 티어 이미지 찾기 (D열 명칭 -> E열 링크)
        const tierRow = db.dataIMG ? db.dataIMG.find(r => String(r[3]).trim() === tierName) : null;
        const tierImgUrl = tierRow ? tierRow[4] : "";

        // 4. 대시보드 카드 생성
        const card = document.createElement('div');
        card.className = 'rank-badge-card';
        card.innerHTML = `
        <div class="rank-title">${raidTitle}</div>
        <div>
          ${tierImgUrl ? `<img src="${tierImgUrl}" class="badge-img">` : '<div style="height:60px;"></div>'}
        </div>
        <div class="rank-value">${rankStr}${rankStr.includes('%') ? '' : '위'}</div>
        <div style="font-size: 11px; color: var(--accent); font-weight: bold; margin-top: 3px;">${tierName}</div>
      `;
        container.appendChild(card);
    });
}





// 회차별 멤버 딜량 통계
function drawTotalMemberDmgChart() {
    const container = document.getElementById('total-member-dmg-chart');
    if (!container || !db.raidStats) return;

    const labels = db.bossData[0].slice(1); // ['1회', '2회'...]

    // 현재 멤버 (탈퇴자 제외)
    const currentMemberSet = new Set(
        db.members ? db.members.slice(1).map(m => String(m[1] || '').trim().replace(/\s+/g, '')) : []
    );

    const aggregatedData = {}; // { "닉네임": { "1회": 딜량합, "2회": 딜량합 ... } } 객체형
    let lastKnownName = "";

    db.raidStats.slice(1).forEach(r => {
        if (r[1] && r[1].toString().trim() !== "") {
            lastKnownName = r[1].toString().trim();
        }
        const name = lastKnownName;
        const cleanName = name.replace(/\s+/g, '');

        if (name && name !== "닉네임" && currentMemberSet.has(cleanName)) {
            const raidTitle = String(r[0]).trim();
            const dmg = Number(r[8].replace(/,/g, '')) || 0;

            if (!aggregatedData[name]) aggregatedData[name] = {};
            if (!aggregatedData[name][raidTitle]) aggregatedData[name][raidTitle] = 0;

            aggregatedData[name][raidTitle] += dmg;
        }
    });

    // 가나다순
    allMemberNames = Object.keys(aggregatedData).sort((a, b) => a.localeCompare(b, 'ko'));

    if (allMemberNames.length === 0) return;

    totalDmgData = new google.visualization.DataTable();
    totalDmgData.addColumn('string', '회차');
    allMemberNames.forEach(name => {
        totalDmgData.addColumn('number', name);
        totalDmgData.addColumn({ type: 'string', role: 'tooltip', p: { html: true } }); // 커스텀 툴팁 (솔직히...)
    });

    // 회차별로 데이터 행 만들기
    const rows = labels.map((title) => {
        const row = [title];
        allMemberNames.forEach(name => {
            const totalSum = aggregatedData[name][title] || 0;

            const tooltip = `
        <div class="google-visualization-tooltip" style="padding:10px; line-height:1.5; border:none;">
          <div style="font-weight:bold; color:#ff4b4b; margin-bottom:5px; border-bottom:1px solid #eee; padding-bottom:3px;">${name}</div>
          <div style="font-size:12px; color:#666;">${title} 총 합산 딜량</div>
          <div style="font-weight:bold; font-size:15px; margin-top:3px;">${totalSum.toLocaleString()}</div>
        </div>`;

            row.push(totalSum);
            row.push(tooltip);
        });
        return row;
    });

    totalDmgData.addRows(rows);

    // 2. 닉네임 버튼 생성
    renderMemberChips();

    // 3. 차트 그리기 (초기 상태는 모두 흐릿하게)
    updateChartHighlight(null);
}

// 강조 칩 렌더링
function renderMemberChips() {
    const container = document.getElementById('member-filter-container');
    if (!container) return;
    container.innerHTML = '';

    allMemberNames.forEach(name => {
        const chip = document.createElement('div');
        chip.className = 'member-chip';
        chip.innerText = name;
        chip.onclick = () => updateChartHighlight(name, chip);
        container.appendChild(chip);
    });
}

// 차트 설정
function updateChartHighlight(selectedName, selectedElement) {
    const isDark = document.body.classList.contains('dark-mode');

    const gridColor = isDark ? '#333333' : '#f5f5f5';
    const textColor = isDark ? '#cccccc' : '#666666';
    const defaultLineColor = isDark ? '#444444' : '#e0e0e0';
    const mutedLineColor = isDark ? '#2d2d2d' : '#f0f0f0';
    const accentColor = '#ff4b4b'; // 하이라이트 색상

    const isAlreadyActive = selectedElement && selectedElement.classList.contains('active');

    // 모든 칩의 활성화 상태 해제
    document.querySelectorAll('.member-chip').forEach(c => c.classList.remove('active'));

    let targetName = selectedName;
    if (isAlreadyActive) {
        targetName = null; // 선택 해제
    } else if (selectedElement) {
        selectedElement.classList.add('active');
    }

    const seriesOptions = {};
    allMemberNames.forEach((name, index) => {
        if (targetName === null) {
            seriesOptions[index] = { color: defaultLineColor, lineWidth: 1.5, areaOpacity: 0.05 };
        } else if (name === targetName) {
            seriesOptions[index] = { color: accentColor, lineWidth: 4, areaOpacity: 0.2, pointSize: 10 };
        } else {
            seriesOptions[index] = { color: mutedLineColor, lineWidth: 0.5, areaOpacity: 0 };
        }
    });

    const options = {
        tooltip: { isHtml: true, trigger: 'both' },
        backgroundColor: 'transparent', // 차트 배경색 다크모드 대응
        chartArea: { width: '90%', height: '80%', backgroundColor: 'transparent' },
        curveType: 'none',
        legend: { position: 'none' },
        series: seriesOptions,
        hAxis: {
            textStyle: { color: textColor, fontSize: 11 },
            baselineColor: gridColor
        },
        vAxis: {
            gridlines: { color: gridColor },
            baselineColor: gridColor,
            textStyle: { color: textColor },
            format: 'short'
        },
        animation: { duration: 400, easing: 'out' }
    };

    if (!totalDmgChart) {
        totalDmgChart = new google.visualization.LineChart(document.getElementById('total-member-dmg-chart'));
    }
    totalDmgChart.draw(totalDmgData, options);
}
