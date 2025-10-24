/**
 * AI Green Score Dashboard - Frontend JavaScript
 * Connects to Flask backend API
 */

// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Global variables
let scoreChart = null;
let carbonChart = null;

async function deleteModel(modelName) {
    if (!confirm(`Are you sure you want to delete "${modelName}"?`)) {
        return;
    }
    
    try {
        showLoading();
        const response = await fetch(`${API_BASE_URL}/models/delete/${encodeURIComponent(modelName)}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification(`Model "${modelName}" deleted successfully!`, 'success');
            await loadData();
        } else {
            throw new Error(data.error || 'Failed to delete model');
        }
    } catch (error) {
        console.error('Error deleting model:', error);
        showNotification(error.message || 'Failed to delete model', 'error');
    } finally {
        hideLoading();
    }
}

async function updateModel(modelData) {
    try {
        const response = await fetch(`${API_BASE_URL}/models/update`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(modelData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            return data;
        } else {
            throw new Error(data.error || 'Failed to update model');
        }
    } catch (error) {
        console.error('Error updating model:', error);
        throw error;
    }
}

// ============================================================================
// Edit Model Modal Functions
// ============================================================================

function showEditModal(modelData) {
    // Create modal HTML
    const modalHTML = `
        <div class="modal fade" id="editModal" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content" style="border-radius: 25px; border: 3px solid var(--primary-green);">
                    <div class="modal-header" style="background: linear-gradient(135deg, var(--forest-green), var(--primary-green)); color: white; border-radius: 22px 22px 0 0;">
                        <h5 class="modal-title fw-bold">
                            <i class="bi bi-pencil-square"></i> Edit Model: ${modelData.name}
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body" style="padding: 30px;">
                        <form id="editModelForm">
                            <input type="hidden" id="editOldName" value="${modelData.name}">
                            <div class="row">
                                <div class="col-md-6 mb-3">
                                    <label class="form-label fw-bold text-success">
                                        <i class="bi bi-tag-fill"></i> Model Name
                                    </label>
                                    <input type="text" class="form-control" id="editModelName" value="${modelData.name}" required>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label class="form-label fw-bold text-success">
                                        <i class="bi bi-bullseye"></i> Accuracy (%)
                                    </label>
                                    <input type="number" class="form-control" id="editAccuracy" value="${modelData.accuracy}" step="0.1" min="0" max="100" required>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label class="form-label fw-bold text-success">
                                        <i class="bi bi-stopwatch-fill"></i> Inference Time (ms)
                                    </label>
                                    <input type="number" class="form-control" id="editInferenceTime" value="${modelData.inferenceTime}" step="0.1" min="0" required>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label class="form-label fw-bold text-success">
                                        <i class="bi bi-clock-fill"></i> Training Time (hours)
                                    </label>
                                    <input type="number" class="form-control" id="editTrainingTime" value="${modelData.trainingTime}" step="0.1" min="0" required>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label class="form-label fw-bold text-success">
                                        <i class="bi bi-hdd-fill"></i> Model Size (MB)
                                    </label>
                                    <input type="number" class="form-control" id="editModelSize" value="${modelData.modelSize}" step="0.1" min="0" required>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label class="form-label fw-bold text-success">
                                        <i class="bi bi-diagram-3-fill"></i> Parameters (Millions)
                                    </label>
                                    <input type="number" class="form-control" id="editParameters" value="${modelData.parameters}" step="0.1" min="0" required>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label class="form-label fw-bold text-success">
                                        <i class="bi bi-lightning-fill"></i> Power Consumption (Watts)
                                    </label>
                                    <input type="number" class="form-control" id="editPowerConsumption" value="${modelData.powerConsumption}" step="1" min="0" required>
                                </div>
                                <div class="col-md-6 mb-3">
                                    <label class="form-label fw-bold text-success">
                                        <i class="bi bi-geo-alt-fill"></i> Region
                                    </label>
                                    <select class="form-select" id="editRegion" required>
                                        <option value="US" ${modelData.region === 'US' ? 'selected' : ''}>🇺🇸 United States</option>
                                        <option value="EU" ${modelData.region === 'EU' ? 'selected' : ''}>🇪🇺 European Union</option>
                                        <option value="NORDIC" ${modelData.region === 'NORDIC' ? 'selected' : ''}>🌲 Nordic Countries</option>
                                        <option value="CHINA" ${modelData.region === 'CHINA' ? 'selected' : ''}>🇨🇳 China</option>
                                        <option value="INDIA" ${modelData.region === 'INDIA' ? 'selected' : ''}>🇮🇳 India</option>
                                        <option value="GLOBAL_AVG" ${modelData.region === 'GLOBAL_AVG' ? 'selected' : ''}>🌍 Global Average</option>
                                    </select>
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer" style="border-top: 2px solid var(--light-green);">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal" style="border-radius: 20px;">
                            <i class="bi bi-x-circle"></i> Cancel
                        </button>
                        <button type="button" class="btn btn-eco" onclick="submitEditForm()" style="padding: 10px 30px;">
                            <i class="bi bi-check-circle"></i> Update Model
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('editModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('editModal'));
    modal.show();
}

async function submitEditForm() {
    const oldName = document.getElementById('editOldName').value;
    const updatedData = {
        oldName: oldName,
        name: document.getElementById('editModelName').value,
        accuracy: parseFloat(document.getElementById('editAccuracy').value),
        inferenceTime: parseFloat(document.getElementById('editInferenceTime').value),
        trainingTime: parseFloat(document.getElementById('editTrainingTime').value),
        modelSize: parseFloat(document.getElementById('editModelSize').value),
        parameters: parseFloat(document.getElementById('editParameters').value),
        powerConsumption: parseFloat(document.getElementById('editPowerConsumption').value),
        region: document.getElementById('editRegion').value
    };
    
    try {
        showLoading();
        const result = await updateModel(updatedData);
        
        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('editModal'));
        modal.hide();
        
        showNotification(`Model "${updatedData.name}" updated successfully! New Green Score: ${result.impact.green_score}`, 'success');
        
        // Reload data
        await loadData();
    } catch (error) {
        showNotification(error.message || 'Failed to update model', 'error');
    } finally {
        hideLoading();
    }
}

// ============================================================================
// Utility Functions
// ============================================================================

function showLoading() {
    document.getElementById('loadingSpinner').style.display = 'block';
}

function hideLoading() {
    document.getElementById('loadingSpinner').style.display = 'none';
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type === 'success' ? 'success' : 'danger'} fade-in`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 9999;
        background: linear-gradient(135deg, ${type === 'success' ? 'var(--primary-green), var(--accent-green)' : '#ef4444, #dc2626'});
        color: white;
        border: none;
        box-shadow: 0 10px 40px rgba(16, 185, 129, 0.4);
        border-radius: 15px;
        padding: 20px;
        min-width: 300px;
    `;
    notification.innerHTML = `
        <i class="bi bi-${type === 'success' ? 'check-circle-fill' : 'exclamation-triangle-fill'}"></i> 
        ${message}
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 4000);
}

function getGradeInfo(score) {
    if (score >= 70) return { grade: 'A+', class: 'grade-excellent', text: 'Excellent', icon: '🌟' };
    if (score >= 60) return { grade: 'A', class: 'grade-good', text: 'Very Good', icon: '⭐' };
    if (score >= 50) return { grade: 'B', class: 'grade-good', text: 'Good', icon: '✨' };
    if (score >= 40) return { grade: 'C', class: 'grade-average', text: 'Average', icon: '⚠️' };
    return { grade: 'D', class: 'grade-poor', text: 'Poor', icon: '❌' };
}

function getTrophyIcon(rank) {
    if (rank === 1) return '🏆';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return '';
}

function formatNumber(num, decimals = 1) {
    if (num >= 1000) {
        return (num / 1000).toFixed(decimals) + 'K';
    }
    return num.toFixed(decimals);
}

// ============================================================================
// API Functions
// ============================================================================

async function fetchModels() {
    try {
        const response = await fetch(`${API_BASE_URL}/models`);
        const data = await response.json();
        
        if (data.success) {
            return data.models;
        } else {
            throw new Error('Failed to fetch models');
        }
    } catch (error) {
        console.error('Error fetching models:', error);
        showNotification('Failed to load models from server', 'error');
        return [];
    }
}

async function fetchStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/stats`);
        const data = await response.json();
        
        if (data.success) {
            return data.stats;
        } else {
            throw new Error('Failed to fetch stats');
        }
    } catch (error) {
        console.error('Error fetching stats:', error);
        return null;
    }
}

async function addModel(modelData) {
    try {
        const response = await fetch(`${API_BASE_URL}/models/add`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(modelData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            return data;
        } else {
            throw new Error(data.error || 'Failed to add model');
        }
    } catch (error) {
        console.error('Error adding model:', error);
        throw error;
    }
}

// ============================================================================
// Update Statistics
// ============================================================================

async function updateStatistics() {
    const stats = await fetchStats();
    
    if (stats) {
        document.getElementById('totalModels').textContent = stats.total_models;
        document.getElementById('avgScore').textContent = stats.avg_green_score.toFixed(1);
        document.getElementById('totalCarbon').textContent = formatNumber(stats.total_carbon);
        document.getElementById('totalEnergy').textContent = formatNumber(stats.total_energy);
    }
}

// ============================================================================
// Render Models
// ============================================================================

function renderModels(models) {
    const container = document.getElementById('modelsContainer');
    const tableBody = document.getElementById('comparisonTableBody');
    
    if (!models || models.length === 0) {
        container.innerHTML = '<p class="text-center text-muted">No models found. Add a model to get started!</p>';
        tableBody.innerHTML = '<tr><td colspan="8" class="text-center">No data available</td></tr>';
        return;
    }
    
    container.innerHTML = '';
    tableBody.innerHTML = '';
    
    models.forEach((modelData, index) => {
        const model = modelData.model;
        const impact = modelData.impact;
        const rank = index + 1;
        const grade = getGradeInfo(impact.green_score);
        const trophy = getTrophyIcon(rank);
        
        // Render Model Card
        const card = `
            <div class="model-card fade-in" style="animation-delay: ${index * 0.1}s">
                <div class="model-header ${grade.class}">
                    <div class="d-flex align-items-center">
                        <div class="rank-badge me-3">${rank}</div>
                        <div>
                            <span class="trophy-icon">${trophy}</span>
                            ${model.name}
                        </div>
                    </div>
                    <div class="text-end">
                        <div style="font-size: 2rem;">${grade.icon}</div>
                        <div style="font-size: 0.9rem; opacity: 0.9;">${grade.text}</div>
                    </div>
                </div>
                <div class="model-body">
                    <div class="text-center mb-4">
                        <div class="score-display">
                            <i class="bi bi-leaf-fill"></i> ${impact.green_score}/100
                        </div>
                        <div class="mt-3">
                            <span class="region-badge">
                                <i class="bi bi-geo-alt-fill"></i> ${model.region}
                            </span>
                        </div>
                    </div>
                    
                    <div class="metric-grid">
                        <div class="metric-item">
                            <div class="metric-label"><i class="bi bi-bullseye"></i> Accuracy</div>
                            <div class="metric-value">${model.accuracy.toFixed(1)}%</div>
                        </div>
                        <div class="metric-item">
                            <div class="metric-label"><i class="bi bi-speedometer"></i> Inference Time</div>
                            <div class="metric-value">${model.inferenceTime.toFixed(1)} ms</div>
                        </div>
                        <div class="metric-item">
                            <div class="metric-label"><i class="bi bi-hdd-fill"></i> Model Size</div>
                            <div class="metric-value">${model.modelSize.toFixed(1)} MB</div>
                        </div>
                        <div class="metric-item">
                            <div class="metric-label"><i class="bi bi-diagram-3"></i> Parameters</div>
                            <div class="metric-value">${model.parameters.toFixed(1)}M</div>
                        </div>
                        <div class="metric-item">
                            <div class="metric-label"><i class="bi bi-cloud-fog2"></i> Carbon Emissions</div>
                            <div class="metric-value">${impact.carbon_emissions_kg.toFixed(1)} kg CO₂</div>
                        </div>
                        <div class="metric-item">
                            <div class="metric-label"><i class="bi bi-lightning-charge"></i> Energy Usage</div>
                            <div class="metric-value">${impact.total_energy_kwh.toFixed(1)} kWh</div>
                        </div>
                    </div>

                    <div class="mt-4">
                        <div class="d-flex justify-content-between mb-2">
                            <span class="fw-semibold text-muted">Sustainability Score</span>
                            <span class="fw-bold" style="color: var(--primary-green);">${impact.green_score}/100</span>
                        </div>
                        <div class="progress-eco">
                            <div class="progress-bar-eco" style="width: ${impact.green_score}%">
                                ${impact.green_score.toFixed(1)}%
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        container.innerHTML += card;
        
        // Render Table Row
        const row = `
            <tr>
                <td><span class="rank-badge" style="width: 35px; height: 35px; font-size: 1rem;">${rank}</span></td>
                <td><strong>${trophy} ${model.name}</strong></td>
                <td><strong style="color: var(--primary-green); font-size: 1.1rem;">${impact.green_score}</strong></td>
                <td><span class="badge bg-success">${grade.grade}</span></td>
                <td>${model.accuracy.toFixed(1)}%</td>
                <td>${model.inferenceTime.toFixed(1)} ms</td>
                <td>${impact.carbon_emissions_kg.toFixed(1)} kg</td>
                <td><span class="region-badge">${model.region}</span></td>
            </tr>
        `;
        tableBody.innerHTML += row;
    });
    
    renderCharts(models);
}

// ============================================================================
// Render Charts
// ============================================================================

function renderCharts(models) {
    if (!models || models.length === 0) return;
    
    const labels = models.map(m => m.model.name);
    const scores = models.map(m => m.impact.green_score);
    const carbon = models.map(m => m.impact.carbon_emissions_kg);
    
    // Green Score Chart
    const scoreCtx = document.getElementById('scoreChart').getContext('2d');
    if (scoreChart) scoreChart.destroy();
    
    scoreChart = new Chart(scoreCtx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Green Score',
                data: scores,
                backgroundColor: scores.map(s => {
                    if (s >= 70) return 'rgba(16, 185, 129, 0.8)';
                    if (s >= 60) return 'rgba(20, 184, 166, 0.8)';
                    if (s >= 50) return 'rgba(234, 179, 8, 0.8)';
                    return 'rgba(239, 68, 68, 0.8)';
                }),
                borderColor: scores.map(s => {
                    if (s >= 70) return 'rgb(16, 185, 129)';
                    if (s >= 60) return 'rgb(20, 184, 166)';
                    if (s >= 50) return 'rgb(234, 179, 8)';
                    return 'rgb(239, 68, 68)';
                }),
                borderWidth: 3,
                borderRadius: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(6, 95, 70, 0.95)',
                    padding: 15,
                    titleFont: { size: 14, weight: 'bold' },
                    bodyFont: { size: 13 },
                    borderColor: 'rgb(16, 185, 129)',
                    borderWidth: 2
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    grid: { color: 'rgba(16, 185, 129, 0.1)' },
                    ticks: { color: '#065f46', font: { weight: 'bold' } }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: '#065f46', font: { weight: 'bold' } }
                }
            }
        }
    });
    
    // Carbon Chart
    const carbonCtx = document.getElementById('carbonChart').getContext('2d');
    if (carbonChart) carbonChart.destroy();
    
    carbonChart = new Chart(carbonCtx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: carbon,
                backgroundColor: [
                    'rgba(16, 185, 129, 0.8)',
                    'rgba(20, 184, 166, 0.8)',
                    'rgba(234, 179, 8, 0.8)',
                    'rgba(239, 68, 68, 0.8)',
                    'rgba(168, 85, 247, 0.8)'
                ],
                borderColor: 'white',
                borderWidth: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: { size: 12, weight: 'bold' },
                        color: '#065f46'
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(6, 95, 70, 0.95)',
                    padding: 15,
                    titleFont: { size: 14, weight: 'bold' },
                    bodyFont: { size: 13 },
                    borderColor: 'rgb(16, 185, 129)',
                    borderWidth: 2,
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + context.parsed.toFixed(1) + ' kg CO₂';
                        }
                    }
                }
            }
        }
    });
}

// ============================================================================
// Load Data
// ============================================================================

async function loadData() {
    showLoading();
    
    try {
        const models = await fetchModels();
        await updateStatistics();
        renderModels(models);
    } catch (error) {
        console.error('Error loading data:', error);
        showNotification('Failed to load data', 'error');
    } finally {
        hideLoading();
    }
}

// ============================================================================
// Form Submission
// ============================================================================

document.getElementById('modelForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const modelData = {
        name: document.getElementById('modelName').value,
        accuracy: parseFloat(document.getElementById('accuracy').value),
        inferenceTime: parseFloat(document.getElementById('inferenceTime').value),
        trainingTime: parseFloat(document.getElementById('trainingTime').value),
        modelSize: parseFloat(document.getElementById('modelSize').value),
        parameters: parseFloat(document.getElementById('parameters').value),
        powerConsumption: parseFloat(document.getElementById('powerConsumption').value),
        region: document.getElementById('region').value
    };
    
    try {
        showLoading();
        const result = await addModel(modelData);
        
        showNotification(`Model "${modelData.name}" added successfully! Green Score: ${result.impact.green_score}`, 'success');
        
        // Reset form
        this.reset();
        
        // Reload data
        await loadData();
    } catch (error) {
        showNotification(error.message || 'Failed to add model', 'error');
    } finally {
        hideLoading();
    }
});

// ============================================================================
// Initialize on Page Load
// ============================================================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('🌿 AI Green Score Dashboard Initialized');
    loadData();
});

// Auto-refresh every 30 seconds
setInterval(() => {
    loadData();
}, 30000);