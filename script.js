/* ========================================
   소아 마취 계산기 - 계산 로직
   Pediatric Anesthesia Calculator
   ======================================== */

// ---- 메인 계산 함수 ----
function calculate() {
  const ageInput = document.getElementById('age');
  const weightInput = document.getElementById('weight');

  // 입력값 가져오기
  const ageMonths = parseFloat(ageInput.value);
  const weight = parseFloat(weightInput.value);

  // 유효성 검사
  ageInput.classList.remove('error');
  weightInput.classList.remove('error');

  let hasError = false;
  if (isNaN(ageMonths) || ageMonths < 0 || ageMonths > 216) {
    ageInput.classList.add('error');
    hasError = true;
  }
  if (isNaN(weight) || weight < 0.5 || weight > 100) {
    weightInput.classList.add('error');
    hasError = true;
  }
  if (hasError) {
    alert('나이(0~216개월)와 몸무게(0.5~100kg)를 올바르게 입력해주세요.');
    return;
  }

  const ageYears = ageMonths / 12;

  // 계산 실행
  const blade = calcBladeSize(ageMonths);
  const mask = calcMaskSize(ageMonths);
  const lma = calcLMASize(weight);
  const ett = calcETTubeSize(ageMonths, ageYears);
  const depth = calcFixationDepth(ageMonths, ageYears, weight, ett.uncuffedNum);
  const hr = calcHeartRate(ageMonths);
  const map = calcMAP(ageMonths);
  const mac = calcMACSevo(ageMonths);
  const tv = calcTidalVolume(weight);
  const rr = calcRespiratoryRate(ageMonths);

  // 결과 표시
  document.getElementById('val-blade').textContent = blade;
  document.getElementById('val-mask').textContent = mask;
  document.getElementById('val-lma').textContent = lma;
  document.getElementById('val-ett').innerHTML = ett.display;
  document.getElementById('val-depth').textContent = depth;
  document.getElementById('val-hr').textContent = hr;
  document.getElementById('val-map').textContent = map;
  document.getElementById('val-mac').textContent = mac;
  document.getElementById('val-tv').textContent = tv;
  document.getElementById('val-rr').textContent = rr;

  // 결과 섹션 표시
  document.getElementById('results').style.display = 'block';
  document.getElementById('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ========================================
// 1. 블레이드 사이즈 (Laryngoscope Blade)
// ========================================
function calcBladeSize(ageMonths) {
  if (ageMonths < 1) {
    return 'Miller 0';
  } else if (ageMonths < 3) {
    return 'Miller 1';
  } else if (ageMonths < 24) {
    return 'Miller 1 / Mac 2';
  } else if (ageMonths < 72) {
    // 2~6세
    return 'Miller 2 / Mac 2';
  } else if (ageMonths < 144) {
    // 6~12세
    return 'Miller 2 / Mac 3';
  } else {
    // >12세
    return 'Mac 3';
  }
}

// ========================================
// 2. Facial Mask Size
// ========================================
function calcMaskSize(ageMonths) {
  if (ageMonths < 3) {
    return 'Size 0';
  } else if (ageMonths < 12) {
    return 'Size 1';
  } else if (ageMonths < 36) {
    // 1~3세
    return 'Size 2';
  } else if (ageMonths < 72) {
    // 3~6세
    return 'Size 2';
  } else if (ageMonths < 120) {
    // 6~10세
    return 'Size 3';
  } else {
    // >10세
    return 'Size 4';
  }
}

// ========================================
// 3. LMA 사이즈 (몸무게 기반)
// ========================================
function calcLMASize(weight) {
  if (weight < 5) {
    return 'Size 1';
  } else if (weight < 10) {
    return 'Size 1.5';
  } else if (weight < 20) {
    return 'Size 2';
  } else if (weight < 30) {
    return 'Size 2.5';
  } else if (weight < 50) {
    return 'Size 3';
  } else if (weight < 70) {
    return 'Size 4';
  } else {
    return 'Size 5';
  }
}

// ========================================
// 4. ET Tube 사이즈
//    - Uncuffed (Cole): (age_yr / 4) + 4
//    - Cuffed (Duracher): (age_yr / 4) + 3.5
// ========================================
function calcETTubeSize(ageMonths, ageYears) {
  let uncuffed, cuffed, uncuffedNum;

  if (ageMonths < 1) {
    // 미숙아/신생아
    uncuffed = '3.0';
    cuffed = '3.0';
    uncuffedNum = 3.0;
  } else if (ageMonths < 3) {
    uncuffed = '3.0 - 3.5';
    cuffed = '3.0';
    uncuffedNum = 3.5;
  } else if (ageMonths < 12) {
    uncuffed = '3.5 - 4.0';
    cuffed = '3.0 - 3.5';
    uncuffedNum = 3.5;
  } else {
    // >= 12개월 (1세 이상): 공식 적용
    const uncuffedCalc = (ageYears / 4) + 4;
    const cuffedCalc = (ageYears / 4) + 3.5;

    // 0.5 단위로 반올림
    const uncuffedRound = roundToHalf(uncuffedCalc);
    const cuffedRound = roundToHalf(cuffedCalc);

    uncuffed = uncuffedRound.toFixed(1);
    cuffed = cuffedRound.toFixed(1);
    uncuffedNum = uncuffedRound;
  }

  const display =
    'Uncuffed: ' + uncuffed + '<br>' +
    'Cuffed: ' + cuffed;

  return { display, uncuffedNum };
}

// 0.5 단위로 반올림 헬퍼
function roundToHalf(num) {
  return Math.round(num * 2) / 2;
}

// ========================================
// 5. 고정깊이 (Fixation Depth at Lip)
//    - 신생아: weight + 6 cm
//    - 1세 이상: (age_yr / 2) + 12 cm
//    - 보조: ETT ID x 3
// ========================================
function calcFixationDepth(ageMonths, ageYears, weight, ettID) {
  let depth;

  if (ageMonths < 12) {
    // 1세 미만: 몸무게 + 6
    depth = weight + 6;
  } else {
    // 1세 이상: (나이/2) + 12
    depth = (ageYears / 2) + 12;
  }

  const depthRound = Math.round(depth * 10) / 10;
  const ettDepth = Math.round(ettID * 3 * 10) / 10;

  return depthRound + ' cm (ID×3: ' + ettDepth + ' cm)';
}

// ========================================
// 6. 심박수 (Heart Rate) - 정상 범위
// ========================================
function calcHeartRate(ageMonths) {
  if (ageMonths < 1) {
    return '120 - 160 bpm';
  } else if (ageMonths < 3) {
    return '100 - 150 bpm';
  } else if (ageMonths < 12) {
    return '90 - 120 bpm';
  } else if (ageMonths < 36) {
    // 1~3세
    return '80 - 130 bpm';
  } else if (ageMonths < 72) {
    // 3~6세
    return '70 - 120 bpm';
  } else if (ageMonths < 144) {
    // 6~12세
    return '65 - 110 bpm';
  } else {
    // >12세
    return '60 - 100 bpm';
  }
}

// ========================================
// 7. 평균혈압 (MAP) - 정상 범위
// ========================================
function calcMAP(ageMonths) {
  if (ageMonths < 1) {
    return '40 - 60 mmHg';
  } else if (ageMonths < 3) {
    return '45 - 65 mmHg';
  } else if (ageMonths < 12) {
    return '50 - 70 mmHg';
  } else if (ageMonths < 36) {
    // 1~3세
    return '55 - 75 mmHg';
  } else if (ageMonths < 72) {
    // 3~6세
    return '60 - 80 mmHg';
  } else if (ageMonths < 144) {
    // 6~12세
    return '65 - 85 mmHg';
  } else {
    // >12세
    return '70 - 90 mmHg';
  }
}

// ========================================
// 8. MAC Sevoflurane (CAM Sevo)
// ========================================
function calcMACSevo(ageMonths) {
  if (ageMonths < 1) {
    return '3.3 %';
  } else if (ageMonths < 6) {
    return '3.2 %';
  } else if (ageMonths < 12) {
    return '2.7 %';
  } else if (ageMonths < 36) {
    // 1~3세
    return '2.5 %';
  } else if (ageMonths < 60) {
    // 3~5세
    return '2.5 %';
  } else if (ageMonths < 144) {
    // 5~12세
    return '2.4 %';
  } else {
    // >12세
    return '2.1 %';
  }
}

// ========================================
// 9. Tidal Volume (일회호흡량)
//    6 ~ 8 mL/kg
// ========================================
function calcTidalVolume(weight) {
  const low = Math.round(weight * 6);
  const high = Math.round(weight * 8);
  return low + ' - ' + high + ' mL';
}

// ========================================
// 10. 호흡수 (Respiratory Rate) - 정상 범위
// ========================================
function calcRespiratoryRate(ageMonths) {
  if (ageMonths < 1) {
    return '30 - 60 회/분';
  } else if (ageMonths < 12) {
    return '25 - 40 회/분';
  } else if (ageMonths < 36) {
    // 1~3세
    return '20 - 30 회/분';
  } else if (ageMonths < 72) {
    // 3~6세
    return '18 - 25 회/분';
  } else if (ageMonths < 144) {
    // 6~12세
    return '15 - 20 회/분';
  } else {
    // >12세
    return '12 - 16 회/분';
  }
}

// ---- Enter 키로 계산 실행 ----
document.addEventListener('DOMContentLoaded', function () {
  var inputs = document.querySelectorAll('.input-group input');
  inputs.forEach(function (input) {
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        calculate();
      }
    });
  });
});
