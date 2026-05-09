<template>
  <div id="app" class="music-player">
    <el-container>
      <el-aside width="250px">
        <div class="sidebar">
          <h2>音乐播放系统</h2>
          <el-menu :default-active="activeMenu" @select="handleMenuSelect">
            <el-menu-item index="library">
              <el-icon><Headset /></el-icon>
              <span>曲库</span>
            </el-menu-item>
            <el-menu-item index="playlists">
              <el-icon><List /></el-icon>
              <span>歌单</span>
            </el-menu-item>
          </el-menu>
          
          <div v-if="activeMenu === 'playlists'" class="playlist-list">
            <el-button type="primary" size="small" @click="showCreatePlaylist = true" style="margin: 10px; width: calc(100% - 20px)">
              创建歌单
            </el-button>
            <div v-for="playlist in playlists" :key="playlist.id" 
                 class="playlist-item" 
                 :class="{ active: currentPlaylistId === playlist.id }"
                 @click="selectPlaylist(playlist.id)">
              {{ playlist.name }}
            </div>
          </div>
        </div>
      </el-aside>
      
      <el-main>
        <div class="content">
          <div v-if="activeMenu === 'library'">
            <h3>曲库</h3>
            <el-table :data="songs" style="width: 100%">
              <el-table-column prop="title" label="歌曲名" width="200"></el-table-column>
              <el-table-column prop="artist" label="艺术家" width="150"></el-table-column>
              <el-table-column prop="album" label="专辑"></el-table-column>
              <el-table-column label="操作" width="100">
                <template #default="scope">
                  <el-button size="small" @click="playSong(scope.row)">播放</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
          
          <div v-if="activeMenu === 'playlists' && currentPlaylistId">
            <h3>{{ getPlaylistName() }}</h3>
            <el-table :data="playlistSongs" style="width: 100%">
              <el-table-column prop="title" label="歌曲名" width="200"></el-table-column>
              <el-table-column prop="artist" label="艺术家" width="150"></el-table-column>
              <el-table-column prop="album" label="专辑"></el-table-column>
              <el-table-column label="操作" width="100">
                <template #default="scope">
                  <el-button size="small" @click="playSong(scope.row)">播放</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-main>
    </el-container>
    
    <div class="player-bar">
      <div class="song-info">
        <div v-if="currentSong">
          <div class="song-title">{{ currentSong.title }}</div>
          <div class="song-artist">{{ currentSong.artist }}</div>
        </div>
      </div>
      
      <div class="controls">
        <el-button-circle @click="playPrevious">
          <el-icon><DArrowLeft /></el-icon>
        </el-button-circle>
        <el-button-circle type="primary" size="large" @click="togglePlay">
          <el-icon v-if="!isPlaying"><VideoPlay /></el-icon>
          <el-icon v-else><VideoPause /></el-icon>
        </el-button-circle>
        <el-button-circle @click="playNext">
          <el-icon><DArrowRight /></el-icon>
        </el-button-circle>
        
        <el-slider v-model="currentTime" :max="currentSong?.duration || 100" style="width: 300px; margin: 0 20px"></el-slider>
      </div>
      
      <div class="lyrics">
        <div v-if="currentSong" class="lyrics-content">
          {{ currentLyric }}
        </div>
      </div>
    </div>
    
    <el-dialog v-model="showCreatePlaylist" title="创建新歌单" width="300px">
      <el-input v-model="newPlaylistName" placeholder="歌单名称"></el-input>
      <template #footer>
        <el-button @click="showCreatePlaylist = false">取消</el-button>
        <el-button type="primary" @click="createPlaylist">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Headset, List, VideoPlay, VideoPause, DArrowLeft, DArrowRight } from '@element-plus/icons-vue'
import axios from 'axios'

const activeMenu = ref('library')
const songs = ref([])
const playlists = ref([])
const playlistSongs = ref([])
const currentPlaylistId = ref(null)
const currentSong = ref(null)
const currentSongIndex = ref(0)
const isPlaying = ref(false)
const currentTime = ref(0)
const showCreatePlaylist = ref(false)
const newPlaylistName = ref('')
const lyricTimer = ref(null)
const currentLyric = ref('')

const fetchSongs = async () => {
  try {
    const res = await axios.get('/api/songs')
    songs.value = res.data
  } catch (err) {
    console.error(err)
  }
}

const fetchPlaylists = async () => {
  try {
    const res = await axios.get('/api/playlists')
    playlists.value = res.data
  } catch (err) {
    console.error(err)
  }
}

const fetchPlaylistSongs = async (playlistId) => {
  try {
    const res = await axios.get(`/api/playlists/${playlistId}/songs`)
    playlistSongs.value = res.data
  } catch (err) {
    console.error(err)
  }
}

const handleMenuSelect = (index) => {
  activeMenu.value = index
  if (index === 'playlists') {
    fetchPlaylists()
  }
}

const selectPlaylist = (playlistId) => {
  currentPlaylistId.value = playlistId
  fetchPlaylistSongs(playlistId)
}

const getPlaylistName = () => {
  const p = playlists.value.find(x => x.id === currentPlaylistId.value)
  return p ? p.name : ''
}

const playSong = (song) => {
  currentSong.value = song
  const songList = activeMenu.value === 'library' ? songs.value : playlistSongs.value
  currentSongIndex.value = songList.findIndex(s => s.id === song.id)
  isPlaying.value = true
  startLyricTimer()
}

const togglePlay = () => {
  isPlaying.value = !isPlaying.value
  if (isPlaying.value) {
    startLyricTimer()
  } else {
    clearInterval(lyricTimer.value)
  }
}

const playPrevious = () => {
  const songList = activeMenu.value === 'library' ? songs.value : playlistSongs.value
  if (songList.length === 0) return
  currentSongIndex.value = (currentSongIndex.value - 1 + songList.length) % songList.length
  currentSong.value = songList[currentSongIndex.value]
  isPlaying.value = true
  startLyricTimer()
}

const playNext = () => {
  const songList = activeMenu.value === 'library' ? songs.value : playlistSongs.value
  if (songList.length === 0) return
  currentSongIndex.value = (currentSongIndex.value + 1) % songList.length
  currentSong.value = songList[currentSongIndex.value]
  isPlaying.value = true
  startLyricTimer()
}

const startLyricTimer = () => {
  clearInterval(lyricTimer.value)
  currentTime.value = 0
  currentLyric.value = ''
  if (!currentSong.value || !currentSong.value.lyrics) return
  
  const lyricLines = currentSong.value.lyrics.split('\n').map(line => {
    const match = line.match(/\[(\d{2}):(\d{2})\.(\d{2})\](.*)/)
    if (match) {
      const minutes = parseInt(match[1])
      const seconds = parseInt(match[2])
      const hundredths = parseInt(match[3])
      return {
        time: minutes * 60 + seconds + hundredths / 100,
        text: match[4]
      }
    }
    return null
  }).filter(Boolean)
  
  let lyricIndex = 0
  lyricTimer.value = setInterval(() => {
    currentTime.value += 0.1
    while (lyricIndex < lyricLines.length && lyricLines[lyricIndex].time <= currentTime.value) {
      currentLyric.value = lyricLines[lyricIndex].text
      lyricIndex++
    }
    if (currentTime.value >= (currentSong.value.duration || 100)) {
      clearInterval(lyricTimer.value)
      playNext()
    }
  }, 100)
}

const createPlaylist = async () => {
  if (!newPlaylistName.value) {
    ElMessage.warning('请输入歌单名称')
    return
  }
  try {
    const res = await axios.post('/api/playlists', { name: newPlaylistName.value })
    playlists.value.push(res.data)
    newPlaylistName.value = ''
    showCreatePlaylist.value = false
    ElMessage.success('歌单创建成功')
  } catch (err) {
    ElMessage.error('创建失败')
    console.error(err)
  }
}

onMounted(() => {
  fetchSongs()
  fetchPlaylists()
})
</script>

<style scoped>
.music-player {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.sidebar {
  background: #f5f7fa;
  height: 100%;
  padding: 20px 0;
}

.sidebar h2 {
  margin: 0 20px 20px;
  font-size: 20px;
}

.playlist-item {
  padding: 10px 20px;
  cursor: pointer;
}

.playlist-item:hover {
  background: #e6f7ff;
}

.playlist-item.active {
  background: #1890ff;
  color: white;
}

.content {
  padding: 20px;
}

.player-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 100px;
  background: #303133;
  color: white;
  display: flex;
  align-items: center;
  padding: 0 30px;
}

.song-info {
  width: 250px;
}

.song-title {
  font-size: 16px;
  font-weight: bold;
}

.song-artist {
  font-size: 12px;
  color: #c0c4cc;
}

.controls {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
}

.lyrics {
  width: 300px;
  text-align: center;
}

.lyrics-content {
  font-size: 14px;
}

.el-button-circle {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  border-radius: 50%;
  background: transparent;
  border: none;
  color: white;
  cursor: pointer;
  padding: 8px;
}

.el-button-circle:hover {
  background: rgba(255, 255, 255, 0.1);
}

.el-button-circle--large {
  width: 50px;
  height: 50px;
  font-size: 24px;
}
</style>
