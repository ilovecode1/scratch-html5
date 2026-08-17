// Copyright (C) 2013 Massachusetts Institute of Technology
//
// This program is free software; you can redistribute it and/or
// modify it under the terms of the GNU General Public License version 2,
// as published by the Free Software Foundation.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program; if not, write to the Free Software
// Foundation, Inc., 51 Franklin Street, Fifth Floor, Boston, MA  02110-1301, USA.

// Scratch HTML5 Player
// Runtime.js
// Tim Mickel, March 2012

// Runtime handles updating logic and drawing at ~30 FPS.
// It also contains the main audio context.

'use strict';

var Runtime = function(scratch) { 
    this.scratch = scratch;
    this.stage = null;
    this.scene = new THREE.Scene();
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.camera = new THREE.OrthographicCamera(240, -240, 180, -180, 1, 1000);
    this.camera.position.z = 100;
    this.reporters = [];
    this.threads = [];
    this.keysPressed = [];
    this.timer = new Timer();

    // Audio Context
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
        this.audioContext = new AudioContextClass();
    } else {
        this.audioContext = null;
    }

    // Runtime values
    this.tempo = 60;
};

Runtime.prototype.loadStart = function() {
    // If the stage is loaded, and all sprits are loaded, let's go!
    var ready = true;
    if (!this.stage || !this.stage.imagesLoaded() || !this.stage.soundsLoaded()) {
        ready = false;
    }
    $.each(this.stage.sprites, function(i, sprite) {
        if (!sprite.imagesLoaded() || !sprite.soundsLoaded()) {
            ready = false;
        }
    });
    if (ready && Instr.wavsLoaded === 21) {
        this.start();
    }
};

Runtime.prototype.start = function() {
    this.scratch.log("Runtime started.");
    
    // Hide loading screen
    $('#loading').hide();
    
    // Bind UI actions
    this.scratch.bindUI();

    // Reset timer
    this.timer.reset();

    // Trigger green flag
    this.triggerGreenFlag();

    // Main loop
    var self = this;
    (function animloop(){
      requestAnimationFrame(animloop);
      self.update();
      self.draw();
    })();
};

Runtime.prototype.update = function() {
    // Scratch runs threads, then checks for newly-triggered events.
    // However, threads that were just triggered don't run until the next frame.
    // So we copy the list of active threads, run them, and then add any newly-triggered threads.
    
    var activeThreads = this.threads.slice(0);
    for (var i = 0; i < activeThreads.length; i++) {
        var thread = activeThreads[i];
        thread.step();
        if (thread.isDone) {
            this.threads.splice(this.threads.indexOf(thread), 1);
        }
    }
};

Runtime.prototype.draw = function() {
    // Update reporter values
    $.each(this.reporters, function(i, reporter) {
        reporter.update();
    });

    this.renderer.render(this.scene, this.camera);
};

Runtime.prototype.triggerGreenFlag = function() {
    this.scratch.log("Green flag triggered.");
    this.timer.reset();
    this.stopAll();
    this.stage.bubbleText = null;
    $.each(this.stage.sprites, function(i, sprite) {
        sprite.bubbleText = null;
    });
    this.triggerEvent("whenGreenFlag");
};

Runtime.prototype.triggerEvent = function(eventName, arg) {
    var self = this;
    
    // Check Stage
    $.each(this.stage.scripts, function(j, script) {
        if (script.blocks[0][0] === eventName) {
            if (arg === undefined || script.blocks[0][1] === arg) {
                self.threads.push(new Interpreter(script, self.stage));
            }
        }
    });
    
    // Check Sprites
    $.each(this.stage.sprites, function(i, sprite) {
        $.each(sprite.scripts, function(j, script) {
            if (script.blocks[0][0] === eventName) {
                if (arg === undefined || script.blocks[0][1] === arg) {
                    self.threads.push(new Interpreter(script, sprite));
                }
            }
        });
    });
};

Runtime.prototype.changeTempoBy = function(tempo) {
    this.tempo = this.tempo + tempo;
    if (this.tempo < 20) {
        this.tempo = 20;
    }
    if (this.tempo > 500) {
        this.tempo = 500;
    }
};

Runtime.prototype.setTempoTo = function(tempo) {
    this.tempo = tempo;
    if (this.tempo < 20) {
        this.tempo = 20;
    }
    if (this.tempo > 500) {
        this.tempo = 500;
    }
};

Runtime.prototype.tempo = function() {
    return this.tempo;
};

Runtime.prototype.stopAll = function() {
    this.threads = [];
    this.stage.stopAllSounds();
    $.each(this.stage.sprites, function(i, sprite) {
        sprite.stopAllSounds();
    });
};
