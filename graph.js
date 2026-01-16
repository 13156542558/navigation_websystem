/**
 * 车载导航系统 - 图数据结构和算法
 * 实现随机图生成、最近点搜索、最短路径计算等功能
 */

class Graph {
    constructor() {
        this.vertices = [];  // 顶点数组
        this.edges = [];     // 边数组
        this.kdTree = null;  // KD树用于最近点搜索
        this.adjacencyList = new Map(); // 邻接表
    }

    /**
     * 生成随机图
     * @param {number} n - 顶点数量 (>= 10000)
     * @param {number} maxConnections - 每个顶点的最大连接数
     */
    generateRandomGraph(n = 10000, maxConnections = 4) {
        console.log(`生成 ${n} 个随机顶点...`);
        
        // 1. 生成随机顶点
        this.vertices = [];
        for (let i = 0; i < n; i++) {
            const x = Math.random() * 1000;  // 0-1000范围内的x坐标
            const y = Math.random() * 800;   // 0-800范围内的y坐标
            this.vertices.push({
                id: i,
                x: x,
                y: y,
                name: `地点${i + 1}`,
                connections: []
            });
        }

        // 2. 构建KD树用于高效最近点搜索
        this.buildKDTree();

        // 3. 为每个顶点创建连接（保证图连通性）
        this.edges = [];
        this.adjacencyList.clear();

        // 初始化邻接表
        for (let i = 0; i < n; i++) {
            this.adjacencyList.set(i, []);
        }

        // 首先创建一个最小生成树保证连通性
        this.createMinimumSpanningTree();

        // 然后为每个顶点添加额外的随机连接
        for (let i = 0; i < n; i++) {
            const currentConnections = this.adjacencyList.get(i).length;
            const additionalConnections = Math.floor(Math.random() * (maxConnections - 1)) + 1;
            
            for (let j = 0; j < additionalConnections && currentConnections + j < maxConnections; j++) {
                // 找到最近的未连接顶点
                const nearest = this.findNearestUnconnectedVertex(i, maxConnections);
                if (nearest !== -1) {
                    this.addEdge(i, nearest);
                }
            }
        }

        // 4. 初始化边的属性（容量、流量等）
        this.initializeEdgeProperties();

        console.log(`图生成完成：${n}个顶点，${this.edges.length}条边`);
        return this;
    }

    /**
     * 构建KD树用于最近点搜索
     */
    buildKDTree() {
        // 简化的KD树实现（实际应用中可以使用更高效的库）
        this.kdTree = {
            points: this.vertices.map(v => ({ x: v.x, y: v.y, id: v.id })),
            findNearest: function(point, k) {
                // 计算所有点到目标点的距离
                const distances = this.points.map(p => ({
                    point: p,
                    distance: Math.sqrt(Math.pow(p.x - point.x, 2) + Math.pow(p.y - point.y, 2))
                }));
                
                // 按距离排序并返回前k个
                distances.sort((a, b) => a.distance - b.distance);
                return distances.slice(0, k).map(d => d.point.id);
            }
        };
    }

    /**
     * 创建最小生成树（Prim算法）
     */
    createMinimumSpanningTree() {
        const n = this.vertices.length;
        const visited = new Array(n).fill(false);
        const minDist = new Array(n).fill(Infinity);
        const parent = new Array(n).fill(-1);
        
        minDist[0] = 0;
        
        for (let i = 0; i < n; i++) {
            // 找到未访问顶点中距离最小的
            let u = -1;
            let min = Infinity;
            for (let j = 0; j < n; j++) {
                if (!visited[j] && minDist[j] < min) {
                    min = minDist[j];
                    u = j;
                }
            }
            
            if (u === -1) break;
            visited[u] = true;
            
            // 如果存在父节点，添加边
            if (parent[u] !== -1) {
                this.addEdge(u, parent[u]);
            }
            
            // 更新相邻顶点的最小距离
            for (let v = 0; v < n; v++) {
                if (!visited[v] && v !== u) {
                    const dist = this.calculateDistance(u, v);
                    if (dist < minDist[v]) {
                        minDist[v] = dist;
                        parent[v] = u;
                    }
                }
            }
        }
    }

    /**
     * 找到最近的未连接顶点
     */
    findNearestUnconnectedVertex(vertexId, maxConnections) {
        const currentConnections = this.adjacencyList.get(vertexId);
        if (currentConnections.length >= maxConnections) return -1;
        
        const vertex = this.vertices[vertexId];
        let nearestId = -1;
        let minDistance = Infinity;
        
        for (let i = 0; i < this.vertices.length; i++) {
            if (i === vertexId) continue;
            
            // 检查是否已连接
            const isConnected = currentConnections.some(conn => conn.vertex === i);
            const targetConnections = this.adjacencyList.get(i);
            
            if (!isConnected && targetConnections.length < maxConnections) {
                const distance = this.calculateDistance(vertexId, i);
                if (distance < minDistance) {
                    minDistance = distance;
                    nearestId = i;
                }
            }
        }
        
        return nearestId;
    }

    /**
     * 添加边
     */
    addEdge(u, v) {
        const distance = this.calculateDistance(u, v);
        
        // 创建边对象
        const edge = {
            id: this.edges.length,
            from: u,
            to: v,
            distance: distance,
            capacity: Math.floor(Math.random() * 50) + 10, // 随机容量 10-60
            currentFlow: 0,
            baseTravelTime: distance * 0.1, // 基础通行时间
            currentTravelTime: 0
        };
        
        this.edges.push(edge);
        
        // 更新邻接表
        this.adjacencyList.get(u).push({
            vertex: v,
            edge: edge.id,
            distance: distance
        });
        
        this.adjacencyList.get(v).push({
            vertex: u,
            edge: edge.id,
            distance: distance
        });
        
        // 更新顶点的连接信息
        this.vertices[u].connections.push({
            to: v,
            edgeId: edge.id
        });
        
        this.vertices[v].connections.push({
            to: u,
            edgeId: edge.id
        });
    }

    /**
     * 计算两个顶点之间的距离
     */
    calculateDistance(u, v) {
        const dx = this.vertices[u].x - this.vertices[v].x;
        const dy = this.vertices[u].y - this.vertices[v].y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * 初始化边的属性
     */
    initializeEdgeProperties() {
        for (const edge of this.edges) {
            edge.currentFlow = Math.floor(Math.random() * edge.capacity * 0.3); // 初始流量为容量的30%
            edge.currentTravelTime = this.calculateTravelTime(edge);
        }
    }

    /**
     * 计算边的通行时间（考虑流量）
     */
    calculateTravelTime(edge) {
        const utilization = edge.currentFlow / edge.capacity;
        // 当利用率超过0.8时，通行时间急剧增加
        if (utilization > 0.8) {
            return edge.baseTravelTime * (1 + 3 * (utilization - 0.8));
        } else if (utilization > 0.5) {
            return edge.baseTravelTime * (1 + (utilization - 0.5));
        }
        return edge.baseTravelTime;
    }

    /**
     * 查找距离指定坐标最近的k个顶点
     */
    findNearestVertices(x, y, k = 100) {
        const targetPoint = { x, y };
        return this.kdTree.findNearest(targetPoint, k);
    }

    /**
     * 计算最短路径（Dijkstra算法）
     * @param {number} start - 起点ID
     * @param {number} end - 终点ID
     * @param {boolean} considerTraffic - 是否考虑交通状况
     */
    findShortestPath(start, end, considerTraffic = false) {
        const n = this.vertices.length;
        const dist = new Array(n).fill(Infinity);
        const prev = new Array(n).fill(-1);
        const visited = new Array(n).fill(false);
        
        dist[start] = 0;
        
        for (let i = 0; i < n; i++) {
            // 找到未访问顶点中距离最小的
            let u = -1;
            let minDist = Infinity;
            for (let j = 0; j < n; j++) {
                if (!visited[j] && dist[j] < minDist) {
                    minDist = dist[j];
                    u = j;
                }
            }
            
            if (u === -1 || u === end) break;
            visited[u] = true;
            
            // 更新相邻顶点的距离
            const neighbors = this.adjacencyList.get(u);
            for (const neighbor of neighbors) {
                const edge = this.edges[neighbor.edge];
                const weight = considerTraffic ? edge.currentTravelTime : edge.distance;
                
                const alt = dist[u] + weight;
                if (alt < dist[neighbor.vertex]) {
                    dist[neighbor.vertex] = alt;
                    prev[neighbor.vertex] = u;
                }
            }
        }
        
        // 重建路径
        const path = [];
        let current = end;
        while (current !== -1) {
            path.unshift(current);
            current = prev[current];
        }
        
        if (path.length === 1 && path[0] !== start) {
            return { path: [], distance: Infinity, time: Infinity };
        }
        
        // 计算总距离和时间
        let totalDistance = 0;
        let totalTime = 0;
        for (let i = 0; i < path.length - 1; i++) {
            const u = path[i];
            const v = path[i + 1];
            
            // 找到连接u和v的边
            const neighbors = this.adjacencyList.get(u);
            const neighbor = neighbors.find(n => n.vertex === v);
            if (neighbor) {
                const edge = this.edges[neighbor.edge];
                totalDistance += edge.distance;
                totalTime += edge.currentTravelTime;
            }
        }
        
        return {
            path: path,
            distance: totalDistance,
            time: totalTime,
            vertices: path.map(id => this.vertices[id])
        };
    }

    /**
     * 获取顶点信息
     */
    getVertex(id) {
        return this.vertices[id];
    }

    /**
     * 获取边信息
     */
    getEdge(id) {
        return this.edges[id];
    }

    /**
     * 获取所有顶点
     */
    getAllVertices() {
        return this.vertices;
    }

    /**
     * 获取所有边
     */
    getAllEdges() {
        return this.edges;
    }

    /**
     * 获取顶点的邻居
     */
    getNeighbors(vertexId) {
        return this.adjacencyList.get(vertexId) || [];
    }

    /**
     * 更新边的流量
     */
    updateEdgeFlow(edgeId, flowChange) {
        const edge = this.edges[edgeId];
        if (!edge) return;
        
        edge.currentFlow = Math.max(0, Math.min(edge.capacity, edge.currentFlow + flowChange));
        edge.currentTravelTime = this.calculateTravelTime(edge);
        
        return edge;
    }

    /**
     * 随机更新交通流量（模拟车流变化）
     */
    updateRandomTraffic() {
        const updates = [];
        const numUpdates = Math.floor(this.edges.length * 0.1); // 更新10%的边
        
        for (let i = 0; i < numUpdates; i++) {
            const edgeId = Math.floor(Math.random() * this.edges.length);
            const flowChange = (Math.random() - 0.5) * 5; // -2.5到+2.5的变化
            const updatedEdge = this.updateEdgeFlow(edgeId, flowChange);
            updates.push(updatedEdge);
        }
        
        return updates;
    }

    /**
     * 检查图是否连通
     * @returns {boolean} 如果图连通返回true，否则返回false
     */
    isConnected() {
        if (this.vertices.length === 0) return true;
        
        const visited = new Array(this.vertices.length).fill(false);
        const stack = [0]; // 从顶点0开始
        
        visited[0] = true;
        let visitedCount = 1;
        
        while (stack.length > 0) {
            const current = stack.pop();
            const neighbors = this.adjacencyList.get(current) || [];
            
            for (const neighbor of neighbors) {
                if (!visited[neighbor.vertex]) {
                    visited[neighbor.vertex] = true;
                    visitedCount++;
                    stack.push(neighbor.vertex);
                }
            }
        }
        
        return visitedCount === this.vertices.length;
    }
}

// 导出Graph类
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Graph;
}
